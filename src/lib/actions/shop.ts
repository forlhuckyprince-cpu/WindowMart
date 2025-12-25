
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
  image: z.instanceof(File).optional(),
});

export async function saveShop(prevState: any, formData: FormData) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', message: 'You must be logged in to save a shop.' };
  }
  
  const existingShopId = formData.get('shop_id') as string | null;
  
  const imageFile = formData.get('image') as File | null;
  const parsed = shopSchema.safeParse({
    shop_name: formData.get('shop_name'),
    description: formData.get('description'),
    category: formData.get('category'),
    latitude: formData.get('latitude'),
    longitude: formData.get('longitude'),
    ...(imageFile && imageFile.size > 0 && { image: imageFile }),
  });

  if (!parsed.success) {
    return { status: 'error', message: 'Invalid form data. Please check your entries.' };
  }

  const { image, ...shopDetails } = parsed.data;
  
  let shopData: any = {
    ...shopDetails,
    owner_id: user.id,
  };

  if (image && image.size > 0) {
      const supabaseAdmin = createAdminClient();
      const fileExt = image.name.split('.').pop();
      const filePath = `${user.id}/shop-image.${fileExt}`;
      const buffer = Buffer.from(await image.arrayBuffer());

      const { error: uploadError } = await supabaseAdmin.storage
        .from('shops')
        .upload(filePath, buffer, { 
            contentType: image.type,
            upsert: true 
        });

      if (uploadError) {
        console.error('Shop image upload error:', uploadError);
        return { status: 'error', message: `Image upload failed: ${uploadError.message}` };
      }

      const { data: urlData } = supabaseAdmin.storage.from('shops').getPublicUrl(filePath);
      shopData.image_url = `${urlData.publicUrl}?t=${new Date().getTime()}`;
  }
  
  let error;
  let shopId = existingShopId;

  if (existingShopId) {
    const { data, error: updateError } = await supabase
        .from('shops')
        .update(shopData)
        .eq('id', existingShopId)
        .eq('owner_id', user.id)
        .select('id')
        .single();
    error = updateError;
    if(data) shopId = data.id;
  } else {
    const { data, error: insertError } = await supabase
        .from('shops')
        .insert(shopData)
        .select('id')
        .single();
    error = insertError;
    if(data) shopId = data.id;
  }

  if (error) {
    console.error('Error saving shop:', error);
    return { status: 'error', message: 'There was an error saving your shop. Please try again.' };
  }

  revalidatePath('/home/my-shop');
  revalidatePath('/home');
  if (shopId) {
    revalidatePath(`/shop/${shopId}`);
  }
  return { status: 'success', message: 'Shop saved successfully!' };
}
