'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const reviewSchema = z.object({
    rating: z.coerce.number().min(1).max(5),
    comment: z.string().optional(),
    shop_id: z.string().uuid(),
});


export async function submitReview(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in to leave a review.' };
    }

    const parsed = reviewSchema.safeParse(Object.fromEntries(formData));

    if (!parsed.success) {
        return { status: 'error', message: 'Invalid review data. Please provide a rating.' };
    }

    const { shop_id, rating, comment } = parsed.data;

    const { error } = await supabase.from('reviews').insert({
        shop_id,
        rating,
        comment,
        user_id: user.id
    });

    if (error) {
        if (error.code === '23505') { // unique constraint violation
            return { status: 'error', message: 'You have already reviewed this shop.' };
        }
        console.error('Error submitting review:', error);
        return { status: 'error', message: 'Failed to submit review.' };
    }

    revalidatePath(`/shop/${shop_id}`);
    revalidatePath('/home/my-shop'); // For seller dashboard stats
    return { status: 'success', message: 'Thank you for your review!' };
}
