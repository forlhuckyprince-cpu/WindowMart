
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { uploadImage } from './image';
import { Product } from '../types';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required.'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'Price must be a positive number.'),
  images: z.array(z.instanceof(File)).max(3, 'You can upload a maximum of 3 images.').optional(),
  shop_id: z.string(),
});

export async function addProduct(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
        return { status: 'error', message: 'You must be logged in.' };
    }

    const images = formData.getAll('images').filter((f): f is File => f instanceof File && f.size > 0);

    const rawData = {
        name: formData.get('name'),
        description: formData.get('description'),
        price: formData.get('price'),
        shop_id: formData.get('shop_id'),
        images: images.length > 0 ? images : undefined,
    };
    
    const parsed = productSchema.safeParse(rawData);

    if (!parsed.success) {
        return { status: 'error', message: 'Invalid product data.', errors: parsed.error.flatten().fieldErrors };
    }
    
    const { images: imageFiles, ...productData } = parsed.data;

    const { data: shop, error: shopError } = await supabase
        .from('shops')
        .select('id')
        .eq('id', parsed.data.shop_id)
        .eq('owner_id', user.id)
        .single();
    
    if (shopError || !shop) {
        return { status: 'error', message: 'You do not have permission to add products to this shop.' };
    }

    // First, insert the product to get an ID
    const { data: newProduct, error } = await supabase.from('products').insert(productData).select().single();
    
    if (error || !newProduct) {
        console.error('Error adding product:', error);
        return { status: 'error', message: 'Failed to add product. Please try again.' };
    }


    let imageUrls: string[] = [];
    if (imageFiles && imageFiles.length > 0) {
        const uploadPromises = imageFiles.map(image => uploadImage(image, 'products', { entityId: productData.shop_id }));
        const uploadResults = await Promise.all(uploadPromises);

        for (const result of uploadResults) {
            if (result.status === 'success' && result.url) {
                imageUrls.push(result.url);
            } else {
                // If an image fails, we should probably roll back the product creation...
                // For now, we'll return an error.
                await supabase.from('products').delete().eq('id', newProduct.id);
                return { status: 'error', message: `Image upload failed: ${result.message}`};
            }
        }
    }

    // Now update the product with the image URLs
    if (imageUrls.length > 0) {
        const { error: updateError } = await supabase.from('products').update({ image_urls: imageUrls }).eq('id', newProduct.id);
        if (updateError) {
             await supabase.from('products').delete().eq('id', newProduct.id);
             return { status: 'error', message: 'Failed to link images to product.' };
        }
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
