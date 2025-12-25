
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { Product } from '../types';
import { createAdminClient } from '../supabase/admin';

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

    // Insert product text data first to get a product ID
    const { data: newProduct, error: productInsertError } = await supabase.from('products').insert({
        ...productData,
    }).select('id').single();

    if (productInsertError || !newProduct) {
        console.error('Error adding product text data:', productInsertError);
        return { status: 'error', message: 'Failed to add product. Please try again.' };
    }
    
    let imageUrls: string[] = [];
    if (imageFiles && imageFiles.length > 0) {
        const supabaseAdmin = createAdminClient();
        for (const image of imageFiles) {
            const fileExt = image.name.split('.').pop();
            const filePath = `${user.id}/${newProduct.id}/${Date.now()}.${fileExt}`;
            const buffer = Buffer.from(await image.arrayBuffer());
            
            const { error: uploadError } = await supabaseAdmin.storage
                .from('products')
                .upload(filePath, buffer, {
                    contentType: image.type,
                    upsert: true
                });

            if (uploadError) {
                console.error('Product image upload failed:', uploadError);
                // Attempt to clean up the created product record
                await supabaseAdmin.from('products').delete().eq('id', newProduct.id);
                return { status: 'error', message: `Image upload failed: ${uploadError.message}`};
            }
            
            const { data: urlData } = supabaseAdmin.storage.from('products').getPublicUrl(filePath);
            imageUrls.push(`${urlData.publicUrl}?t=${new Date().getTime()}`);
        }

        // Now update the product with the image URLs
        const { error: imageUpdateError } = await supabase
            .from('products')
            .update({ image_urls: imageUrls })
            .eq('id', newProduct.id);

        if (imageUpdateError) {
            console.error('Error updating product with images:', imageUpdateError);
            return { status: 'error', message: 'Product was created, but failed to save images.' };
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
    
    // Note: This does not delete the images from storage to avoid complexity.
    // A more robust solution might involve a cron job or function to clean up orphaned images.

    revalidatePath('/home/my-products');
    revalidatePath(`/shop/${product.shop_id}`);
    revalidatePath('/home');
    return { status: 'success', message: 'Product deleted.' };
}
