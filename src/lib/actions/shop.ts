
'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

const shopSchema = z.object({
  id: z.string().optional(),
  shop_name: z.string().min(3, 'Shop name must be at least 3 characters.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  category: z.string().min(2, 'Category must be at least 2 characters.'),
  latitude: z.number(),
  longitude: z.number(),
});

export async function upsertShop(shopData: z.infer<typeof shopSchema>) {
    const supabase = createClient();
    const { data: { user }} = await supabase.auth.getUser();
    
    if (!user) {
        return { error: { message: "You must be logged in to manage a shop." }};
    }
    
    const parsedData = shopSchema.safeParse(shopData);
    if (!parsedData.success) {
        return { error: { message: parsedData.error.errors.map(e => e.message).join(', ') }};
    }
    
    const { id, ...dataToUpsert } = parsedData.data;

    // For updates, check if user is the owner
    if (id) {
        const { data: existingShop, error: fetchError } = await supabase
            .from('shops')
            .select('owner_id')
            .eq('id', id)
            .single();

        if (fetchError || !existingShop || existingShop.owner_id !== user.id) {
            return { error: { message: "You are not authorized to update this shop." }};
        }
    }

    const { error } = await supabase.from('shops').upsert(
        { id: id, owner_id: user.id, ...dataToUpsert },
        { onConflict: 'id' }
    );
    
    if (error) {
        console.error('Error upserting shop:', error);
        return { error: { message: 'There was an issue saving your shop. Please try again.'} };
    }
    
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/my-shop');
    
    return { error: null };
}
