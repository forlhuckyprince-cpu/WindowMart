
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
  image: z.instanceof(File).optional(),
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

  const { image, ...shopDetails } = parsed.data;
  let imageUrl: string | undefined = undefined;
  
  let savedShop: Shop | null = null;

  try {
      // Step 1: Insert or Update shop details to get an ID.
      // If we are creating a new shop, we need the ID before we can upload the image to the correct path.
      if (existingShopId) {
        const { data, error: updateError } = await supabase
            .from('shops')
            .update(shopDetails)
            .eq('id', existingShopId)
            .eq('owner_id', user.id)
            .select()
            .single();
        if (updateError) throw updateError;
        savedShop = data;
      } else {
        const { data, error: insertError } = await supabase
            .from('shops')
            .insert({ ...shopDetails, owner_id: user.id })
            .select()
            .single();
        if (insertError) throw insertError;
        savedShop = data;
      }
      
      // Step 2: If there's an image, upload it.
      if (imageFile && savedShop) {
        const fileExt = imageFile.name.split('.').pop();
        const filePath = `${user.id}/${savedShop.id}/shop-image.${fileExt}`;

        const { error: uploadError } = await supabase.storage
            .from('shops')
            .upload(filePath, imageFile, { upsert: true });

        if (uploadError) {
            throw new Error(`Image upload failed: ${uploadError.message}`);
        }
        
        const { data: urlData } = supabase.storage
            .from('shops')
            .getPublicUrl(filePath);
            
        imageUrl = `${urlData.publicUrl}?t=${new Date().getTime()}`;

        // Step 3: Update the shop with the new image URL.
        const { data: finalShop, error: imageUrlUpdateError } = await supabase
            .from('shops')
            .update({ image_url: imageUrl })
            .eq('id', savedShop.id)
            .select()
            .single();
        
        if (imageUrlUpdateError) throw imageUrlUpdateError;
        savedShop = finalShop;
      }

  } catch (err: any) {
      console.error('Error saving shop:', err);
      // Attempt to clean up if something went wrong during creation
      if (!existingShopId && savedShop?.id) {
          const adminClient = createAdminClient();
          await adminClient.from('shops').delete().eq('id', savedShop.id);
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


export async function updateShopImage(shopId: string, url: string) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in to update the shop image.' };
    }

    try {
        const { error: dbError } = await supabase
            .from('shops')
            .update({ image_url: url })
            .eq('id', shopId)
            .eq('owner_id', user.id);

        if (dbError) {
            throw dbError;
        }

        revalidatePath('/home/my-shop');
        revalidatePath(`/shop/${shopId}`);
        revalidatePath('/home');
        return { status: 'success', message: 'Shop image updated successfully!' };
    } catch (error: any) {
        console.error('Error updating shop image:', error);
        return { status: 'error', message: `Failed to update image: ${error.message}` };
    }
}

