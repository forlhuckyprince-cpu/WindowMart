
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createAdminClient } from '../supabase/admin';

const shopSchema = z.object({
  shop_name: z.string().min(3, 'Shop name must be at least 3 characters long'),
  description: z.string().optional(),
  category: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
});

type ActionState = {
  status: 'success' | 'error';
  message: string;
  imageUrl?: string;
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
    return { status: 'error', message: 'Invalid form data. Please check your entries.' };
  }

  const shopDetails = parsed.data;
  
  let shopData: any = {
    ...shopDetails,
    owner_id: user.id,
  };

  let shopId = existingShopId;

  try {
      if (existingShopId) {
        const { data, error: updateError } = await supabase
            .from('shops')
            .update(shopData)
            .eq('id', existingShopId)
            .eq('owner_id', user.id)
            .select('id')
            .single();
        if (updateError) throw updateError;
        if(data) shopId = data.id;
      } else {
        const { data, error: insertError } = await supabase
            .from('shops')
            .insert(shopData)
            .select('id')
            .single();
        if (insertError) throw insertError;
        if(data) shopId = data.id;
      }
  } catch (err: any) {
      console.error('Error saving shop:', err);
      return { status: 'error', message: 'There was an error saving your shop. Please try again.' };
  }

  revalidatePath('/home/my-shop');
  revalidatePath('/home');
  if (shopId) {
    revalidatePath(`/shop/${shopId}`);
  }
  return { status: 'success', message: 'Shop details saved successfully!' };
}


const shopImageSchema = z.object({
    image: z.instanceof(File).refine(file => file.size > 0, 'Please select an image.'),
    shop_id: z.string().uuid('A valid shop ID is required.'),
});

export async function updateShopImage(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in to update the shop image.' };
    }

    const parsed = shopImageSchema.safeParse({ 
        image: formData.get('image'),
        shop_id: formData.get('shop_id')
    });

    if (!parsed.success) {
        return { status: 'error', message: 'Invalid file. Please select an image.' };
    }

    const { image, shop_id } = parsed.data;

    try {
        // Verify user owns the shop
        const { data: shop, error: ownerError } = await supabase.from('shops').select('id').eq('id', shop_id).eq('owner_id', user.id).single();
        if (ownerError || !shop) {
             return { status: 'error', message: 'You are not authorized to update this shop.' };
        }

        const supabaseAdmin = createAdminClient();
        const fileExt = image.name.split('.').pop();
        const filePath = `${user.id}/${shop_id}/shop-image.${fileExt}`;
        const buffer = Buffer.from(await image.arrayBuffer());

        const { error: uploadError } = await supabaseAdmin.storage
            .from('shops')
            .upload(filePath, buffer, {
                contentType: image.type,
                upsert: true,
            });

        if (uploadError) {
            throw uploadError;
        }

        const { data: urlData } = supabaseAdmin.storage
            .from('shops')
            .getPublicUrl(filePath);

        const image_url = `${urlData.publicUrl}?t=${new Date().getTime()}`;

        const { error: dbError } = await supabase
            .from('shops')
            .update({ image_url })
            .eq('id', shop_id);

        if (dbError) {
            throw dbError;
        }

        revalidatePath('/home/my-shop');
        revalidatePath(`/shop/${shop_id}`);
        return { status: 'success', message: 'Shop image updated successfully!' };
    } catch (error: any) {
        console.error('Error updating shop image:', error);
        return { status: 'error', message: `Failed to update image: ${error.message}` };
    }
}
