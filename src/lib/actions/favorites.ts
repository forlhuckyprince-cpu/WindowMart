'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function toggleFavorite(shopId: string, isFavorited: boolean) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', message: 'You must be logged in to favorite a shop.' };
  }

  if (isFavorited) {
    // Remove from favorites
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('shop_id', shopId)
      .eq('user_id', user.id);

    if (error) {
      console.error('Error removing favorite:', error);
      return { status: 'error', message: 'Could not remove from favorites.' };
    }
  } else {
    // Add to favorites
    const { error } = await supabase
      .from('favorites')
      .insert({ shop_id: shopId, user_id: user.id });

    if (error) {
      console.error('Error adding favorite:', error);
      return { status: 'error', message: 'Could not add to favorites.' };
    }
  }

  // Revalidate paths to update UI
  revalidatePath('/home');
  revalidatePath(`/shop/${shopId}`);
  revalidatePath('/home/favorites');

  return { status: 'success' };
}
