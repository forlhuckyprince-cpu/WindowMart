
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const shopSchema = z.object({
  shop_name: z.string().min(3, 'Shop name must be at least 3 characters long'),
  description: z.string().optional(),
  category: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  image_url: z.string().optional(),
});

export async function saveShop(prevState: any, formData: FormData) {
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

  const shopData = {
    ...parsed.data,
    owner_id: user.id,
  };
  
  let error;
  if (existingShopId) {
    // Update existing shop
    ({ error } = await supabase
        .from('shops')
        .update(shopData)
        .eq('id', existingShopId)
        .eq('owner_id', user.id)
    );
  } else {
    // Create new shop
    ({ error } = await supabase
        .from('shops')
        .insert(shopData)
    );
  }

  if (error) {
    console.error('Error saving shop:', error);
    return { status: 'error', message: 'There was an error saving your shop. Please try again.' };
  }

  revalidatePath('/home/my-shop');
  revalidatePath('/home');
  revalidatePath('/shop/.*');
  return { status: 'success', message: 'Shop saved successfully!' };
}
