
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
  image_url: z.string().url('An image is required.').min(1, 'An image is required.'),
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
  
  const parsed = shopSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    console.error('Form validation error:', parsed.error);
    const errorMessage = parsed.error.issues[0]?.message || 'Invalid form data.';
    return { status: 'error', message: errorMessage };
  }

  let shopData = parsed.data;
  let savedShop: Shop | null = null;
  let shopId = existingShopId;

  try {
    if (existingShopId) {
      // Update existing shop
      const { data, error } = await supabase
        .from('shops')
        .update(shopData)
        .eq('id', existingShopId)
        .eq('owner_id', user.id)
        .select()
        .single();
      
      if (error) throw error;
      savedShop = data;

    } else {
      // Create new shop
      const { data, error } = await supabase
        .from('shops')
        .insert({ ...shopData, owner_id: user.id })
        .select()
        .single();

      if (error) throw error;
      savedShop = data;
      shopId = savedShop.id;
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

export async function uploadShopImage(formData: FormData): Promise<{status: 'success' | 'error', message: string, imageUrl?: string, shopId?: string}> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in to upload an image.' };
    }
    
    const imageFile = formData.get('image') as File | null;
    let shopId = formData.get('shop_id') as string | null;

    if (!imageFile || imageFile.size === 0) {
        return { status: 'error', message: 'Please select an image file to upload.' };
    }

    try {
        // If it's a new shop (no ID), create a temporary record to get an ID.
        if (!shopId) {
            const { data: newShop, error: insertError } = await supabase
                .from('shops')
                .insert({ owner_id: user.id, shop_name: 'New Shop (temp)' })
                .select('id')
                .single();
            if (insertError) throw insertError;
            shopId = newShop.id;
        }

        const filePath = `${user.id}/${shopId}/shop-image.${imageFile.name.split('.').pop()}`;

        // Upload the image
        const { error: uploadError } = await supabase.storage
            .from('shops')
            .upload(filePath, imageFile, { upsert: true });

        if (uploadError) throw uploadError;

        // Get the public URL
        const { data: urlData } = supabase.storage
            .from('shops')
            .getPublicUrl(filePath);

        if (!urlData.publicUrl) throw new Error("Failed to get public URL for the image.");
        
        const imageUrl = `${urlData.publicUrl}?t=${new Date().getTime()}`;

        // Update the shop record with the new image URL
        const { error: dbError } = await supabase
            .from('shops')
            .update({ image_url: imageUrl })
            .eq('id', shopId);

        if (dbError) throw dbError;
        
        revalidatePath(`/shop/${shopId}`);

        return { status: 'success', message: 'Image uploaded successfully!', imageUrl, shopId };

    } catch (err: any) {
        console.error("Error uploading shop image:", err);
        return { status: 'error', message: err.message || "An unexpected error occurred during image upload." };
    }
}
