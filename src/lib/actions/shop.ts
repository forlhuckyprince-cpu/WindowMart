
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { Shop } from '../types';

const shopSchema = z.object({
  shop_name: z.string().min(3, 'Shop name must be at least 3 characters long'),
  description: z.string().optional(),
  category: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
});

type ActionState = {
  status: 'success' | 'error' | '';
  message: string;
  data?: Shop | null;
}

export async function saveShop(prevState: any, formData: FormData): Promise<ActionState> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', message: 'You must be logged in to save a shop.' };
  }
  
  const existingShopId = formData.get('shop_id') as string | null;
  const imageFile = formData.get('image') as File | null;
  
  const parsed = shopSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    console.error('Form validation error:', parsed.error);
    return { status: 'error', message: 'Invalid form data. Please check your entries.' };
  }

  let shopData = parsed.data;
  let shopId = existingShopId;
  let savedShop: Shop | null = null;
  let imageUrl: string | undefined = undefined;

  try {
    // If it's a NEW shop, create it first to get an ID.
    if (!shopId) {
      const { data: newShop, error: insertError } = await supabase
        .from('shops')
        .insert({ ...shopData, owner_id: user.id })
        .select()
        .single();
      
      if (insertError) throw new Error(`Failed to create shop: ${insertError.message}`);
      
      savedShop = newShop;
      shopId = newShop.id;
    }

    // Now, handle the image upload if a file exists. We need a shopId for this.
    if (imageFile && imageFile.size > 0 && shopId) {
      const filePath = `${user.id}/${shopId}/shop-image.${imageFile.name.split('.').pop()}`;

      // 1. Upload image
      const { error: uploadError } = await supabase.storage
          .from('shops')
          .upload(filePath, imageFile, { upsert: true });

      if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);
      
      // 2. Get public URL
      const { data: urlData } = supabase.storage
          .from('shops')
          .getPublicUrl(filePath);
          
      if (!urlData.publicUrl) throw new Error("Failed to get public URL for the image.");

      imageUrl = `${urlData.publicUrl}?t=${new Date().getTime()}`;
    }

    // If we have an image URL OR if it's an existing shop being updated, run the update.
    const dataToUpdate = { 
        ...shopData, 
        ...(imageUrl && { image_url: imageUrl })
    };
    
    // We only need to update if it's an existing shop OR if a new shop had an image to link.
    if (existingShopId || imageUrl) {
        const { data: updatedShop, error: updateError } = await supabase
            .from('shops')
            .update(dataToUpdate)
            .eq('id', shopId!)
            .eq('owner_id', user.id)
            .select()
            .single();

        if (updateError) throw new Error(`Failed to update shop details: ${updateError.message}`);
        savedShop = updatedShop;
    }

    // Revalidate paths
    revalidatePath('/home/my-shop');
    revalidatePath('/home');
    if (shopId) {
      revalidatePath(`/shop/${shopId}`);
    }
  
    return { status: 'success', message: 'Shop details saved successfully!', data: savedShop };

  } catch (err: any) {
      console.error('Error in saveShop action:', err);
      return { status: 'error', message: err.message || 'An unexpected error occurred.' };
  }
}
