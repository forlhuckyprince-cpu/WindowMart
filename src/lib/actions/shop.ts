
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
  
  const parsed = shopSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { status: 'error', message: 'Invalid form data. Please check your entries.' };
  }

  const shopDetails = parsed.data;
  
  let shopData: any = {
    ...shopDetails,
    owner_id: user.id,
  };

  let savedShop: Shop | null = null;

  try {
      if (existingShopId) {
        const { data, error: updateError } = await supabase
            .from('shops')
            .update(shopData)
            .eq('id', existingShopId)
            .eq('owner_id', user.id)
            .select()
            .single();
        if (updateError) throw updateError;
        savedShop = data;
      } else {
        const { data, error: insertError } = await supabase
            .from('shops')
            .insert(shopData)
            .select()
            .single();
        if (insertError) throw insertError;
        savedShop = data;
      }
  } catch (err: any) {
      console.error('Error saving shop:', err);
      return { status: 'error', message: 'There was an error saving your shop. Please try again.' };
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
