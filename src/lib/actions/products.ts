
'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

const productSchema = z.object({
  id: z.string().optional(),
  shop_id: z.string(),
  name: z.string().min(3, 'Product name must be at least 3 characters.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  price: z.preprocess(
    (a) => parseFloat(z.string().parse(a)),
    z.number().positive('Price must be a positive number.')
  ),
  image_url: z.string().url('Please enter a valid URL.').optional().or(z.literal('')),
});

export async function upsertProduct(productData: z.infer<typeof productSchema>) {
    const supabase = createClient();
    const { data: { user }} = await supabase.auth.getUser();
    
    if (!user) {
        return { error: { message: "You must be logged in to manage products." }};
    }
    
    // Check if user owns the shop
    const { data: shop, error: shopError } = await supabase
        .from('shops')
        .select('owner_id')
        .eq('id', productData.shop_id)
        .single();
    
    if (shopError || !shop || shop.owner_id !== user.id) {
        return { error: { message: "You are not authorized to manage products for this shop." }};
    }

    const parsedData = productSchema.safeParse(productData);
    if (!parsedData.success) {
        return { error: { message: parsedData.error.errors.map(e => e.message).join(', ') }};
    }
    
    const { id, ...dataToUpsert } = parsedData.data;

    const { error } = await supabase.from('products').upsert(
        { id: id, ...dataToUpsert },
        { onConflict: 'id' }
    );
    
    if (error) {
        console.error('Error upserting product:', error);
        return { error: { message: 'There was a problem saving the product. Please try again.'} };
    }
    
    revalidatePath('/dashboard/my-products');
    revalidatePath(`/shop/${dataToUpsert.shop_id}`);
    
    return { error: null };
}

export async function deleteProduct(productId: string) {
    const supabase = createClient();
    const { data: { user }} = await supabase.auth.getUser();

    if (!user) {
        return { error: { message: "You must be logged in to delete products." }};
    }

    // Verify ownership before deleting
    const { data: product, error: productError } = await supabase
        .from('products')
        .select('shop_id')
        .eq('id', productId)
        .single();
    
    if (productError || !product) {
         return { error: { message: "Product not found or you don't have permission." }};
    }

    const { data: shop, error: shopError } = await supabase
        .from('shops')
        .select('owner_id')
        .eq('id', product.shop_id)
        .single();
    
    if (shopError || !shop || shop.owner_id !== user.id) {
        return { error: { message: "You are not authorized to delete this product." }};
    }

    const { error } = await supabase.from('products').delete().eq('id', productId);

    if (error) {
        console.error('Error deleting product:', error);
        return { error: { message: 'There was a problem deleting the product. Please try again.'} };
    }

    revalidatePath('/dashboard/my-products');
    revalidatePath(`/shop/${product.shop_id}`);

    return { error: null };
}
