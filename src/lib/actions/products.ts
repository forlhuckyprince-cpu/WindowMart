
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required.'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'Price must be a positive number.'),
  image_urls: z.array(z.string().url()).optional().default([]),
  shop_id: z.string(),
});

export async function addProduct(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
        return { status: 'error', message: 'You must be logged in.' };
    }

    const rawData = {
        name: formData.get('name'),
        description: formData.get('description'),
        price: formData.get('price'),
        shop_id: formData.get('shop_id'),
        image_urls: formData.getAll('image_urls'),
    };
    
    const parsed = productSchema.safeParse(rawData);

    if (!parsed.success) {
        return { status: 'error', message: 'Invalid product data.', errors: parsed.error.flatten().fieldErrors };
    }
    
    // Verify user owns the shop
    const { data: shop, error: shopError } = await supabase
        .from('shops')
        .select('id')
        .eq('id', parsed.data.shop_id)
        .eq('owner_id', user.id)
        .single();
    
    if (shopError || !shop) {
        return { status: 'error', message: 'You do not have permission to add products to this shop.' };
    }

    const { error } = await supabase.from('products').insert(parsed.data);

    if (error) {
        console.error('Error adding product:', error);
        return { status: 'error', message: 'Failed to add product. Please try again.' };
    }

    revalidatePath('/home/my-products');
    revalidatePath(`/shop/${parsed.data.shop_id}`);
    revalidatePath('/home');
    return { status: 'success', message: 'Product added successfully!' };
}

export async function deleteProduct(productId: string) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in.' };
    }

    // First, get the product to verify ownership via the shop
    const { data: product, error: productError } = await supabase
        .from('products')
        .select('*, shops(owner_id)')
        .eq('id', productId)
        .single();
    
    if (productError || !product) {
        return { status: 'error', message: 'Product not found.' };
    }
    
    const shop = Array.isArray(product.shops) ? product.shops[0] : product.shops;

    if (shop?.owner_id !== user.id) {
        return { status: 'error', message: 'You do not have permission to delete this product.' };
    }

    const { error } = await supabase.from('products').delete().eq('id', productId);

    if (error) {
        return { status: 'error', message: 'Failed to delete product.' };
    }

    revalidatePath('/home/my-products');
    revalidatePath(`/shop/${product.shop_id}`);
    revalidatePath('/home');
    return { status: 'success', message: 'Product deleted.' };
}
