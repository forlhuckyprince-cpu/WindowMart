
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { uploadImage } from './image';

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
  
  const formValues: { [key: string]: any } = {};
  for (const [key, value] of formData.entries()) {
      if (value instanceof File && value.size === 0) {
      } else {
          formValues[key] = value;
      }
  }

  const parsed = shopSchema.safeParse(formValues);

  if (!parsed.success) {
    return { status: 'error', message: 'Invalid form data. Please check your entries.' };
  }

  const { image, ...shopDetails } = parsed.data;
  let imageUrl: string | undefined;

  if (image) {
      const imageFormData = new FormData();
      imageFormData.append('file', image);
      const uploadResult = await uploadImage(imageFormData, 'shops');
      if (uploadResult.status === 'error') {
          return { status: 'error', message: `Image upload failed: ${uploadResult.message}` };
      }
      imageUrl = uploadResult.url;
  }

  const shopData = {
    ...shopDetails,
    owner_id: user.id,
    ...(imageUrl && { image_url: imageUrl }),
  };
  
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
