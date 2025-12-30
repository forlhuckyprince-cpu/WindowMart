
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { Shop } from '../types';
import { createAdminClient } from '../supabase/admin';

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

  const shopDetails = parsed.data;
  let imageUrl: string | undefined = undefined;

  // Step 1: Handle image upload first, if an image is provided.
  if (imageFile && imageFile.size > 0) {
    // Use existingShopId or generate a new ID for the path to keep it consistent.
    const shopIdForPath = existingShopId || crypto.randomUUID();
    const fileExt = imageFile.name.split('.').pop();
    const filePath = `${user.id}/${shopIdForPath}/shop-image.${fileExt}`;

    const { error: uploadError } = await supabase.storage
        .from('shops')
        .upload(filePath, imageFile, { upsert: true });

    if (uploadError) {
        console.error('Image upload failed:', uploadError);
        return { status: 'error', message: `Image upload failed: ${uploadError.message}` };
    }
    
    const { data: urlData } = supabase.storage
        .from('shops')
        .getPublicUrl(filePath);
        
    imageUrl = `${urlData.publicUrl}?t=${new Date().getTime()}`;
  }


  // Step 2 & 3: Create or update the shop with all data.
  let savedShop: Shop | null = null;

  try {
      if (existingShopId) {
        // Update existing shop
        const { data, error: updateError } = await supabase
            .from('shops')
            .update({ 
                ...shopDetails, 
                ...(imageUrl && { image_url: imageUrl }) // Only include image_url if it was updated
            })
            .eq('id', existingShopId)
            .eq('owner_id', user.id)
            .select()
            .single();
        if (updateError) throw updateError;
        savedShop = data;
      } else {
        // Create new shop
        const { data, error: insertError } = await supabase
            .from('shops')
            .insert({ 
                ...shopDetails, 
                owner_id: user.id,
                image_url: imageUrl, // Include the new image URL
            })
            .select()
            .single();
        if (insertError) throw insertError;
        savedShop = data;
      }

  } catch (err: any) {
      console.error('Error saving shop to database:', err);
      // If something goes wrong, especially during creation, try to clean up the uploaded image.
      if (imageUrl) {
        const filePath = new URL(imageUrl).pathname.split('/shops/')[1];
        if (filePath) {
            const adminClient = createAdminClient();
            await adminClient.storage.from('shops').remove([decodeURIComponent(filePath)]);
        }
      }
      return { status: 'error', message: `There was an error saving your shop: ${err.message}` };
  }

  revalidatePath('/home/my-shop');
  revalidatePath('/home');
  if (savedShop) {
    revalidatePath(`/shop/${savedShop.id}`);
  }
  return { status: 'success', message: 'Shop details saved successfully!', data: savedShop };
}
