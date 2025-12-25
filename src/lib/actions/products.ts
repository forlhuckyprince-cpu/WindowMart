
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
  shop_id: z.string(),
});

export async function addProduct(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
        return { status: 'error', message: 'You must be logged in.' };
    }

    const images = formData.getAll('images').filter((f): f is File => f instanceof File && f.size > 0);
    
    const parsed = productSchema.safeParse(Object.fromEntries(formData));

    if (!parsed.success) {
        return { status: 'error', message: 'Invalid product data.', errors: parsed.error.flatten().fieldErrors };
    }
    
    const productData = parsed.data;

    try {
        const { data: shop, error: shopError } = await supabase
            .from('shops')
            .select('id')
            .eq('id', productData.shop_id)
            .eq('owner_id', user.id)
            .single();
        
        if (shopError || !shop) {
            return { status: 'error', message: 'You do not have permission to add products to this shop.' };
        }

        const { data: newProduct, error: productInsertError } = await supabase.from('products').insert(productData).select('id').single();

        if (productInsertError || !newProduct) {
            throw productInsertError || new Error("Failed to create product entry.");
        }
        
        let imageUrls: string[] = [];
        if (images && images.length > 0) {
            const supabaseAdmin = createAdminClient();
            for (const image of images) {
                const fileExt = image.name.split('.').pop();
                const filePath = `${user.id}/${newProduct.id}/${Date.now()}.${fileExt}`;
                const buffer = Buffer.from(await image.arrayBuffer());
                
                const { error: uploadError } = await supabaseAdmin.storage
                    .from('products')
                    .upload(filePath, buffer, {
                        contentType: image.type,
                        upsert: false
                    });

                if (uploadError) {
                    console.error('Product image upload failed:', uploadError);
                    // Attempt to clean up the failed product entry
                    await supabaseAdmin.from('products').delete().eq('id', newProduct.id);
                    return { status: 'error', message: `Image upload failed: ${uploadError.message}`};
                }
                
                const { data: urlData } = supabaseAdmin.storage.from('products').getPublicUrl(filePath);
                imageUrls.push(`${urlData.publicUrl}?t=${new Date().getTime()}`);
            }

            const { error: imageUpdateError } = await supabase
                .from('products')
                .update({ image_urls: imageUrls })
                .eq('id', newProduct.id);

            if (imageUpdateError) {
                // Product was created but image URLs couldn't be saved.
                // This is a partial failure state. The user might need to edit the product.
                console.error('Error updating product with images:', imageUpdateError);
                return { status: 'error', message: 'Product was created, but failed to save images. Please edit the product to add them again.' };
            }
        }

        revalidatePath('/home/my-products');
        revalidatePath(`/shop/${productData.shop_id}`);
        revalidatePath('/home');
        return { status: 'success', message: 'Product added successfully!' };

    } catch (error: any) {
        console.error('Error in addProduct action:', error);
        return { status: 'error', message: error.message || 'An unexpected error occurred.' };
    }
}

export async function deleteProduct(productId: string) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in.' };
    }

    try {
        const { data: product, error: productError } = await supabase
            .from('products')
            .select('shop_id, image_urls, shops(owner_id)')
            .eq('id', productId)
            .single();
        
        if (productError || !product) {
            return { status: 'error', message: 'Product not found.' };
        }
        
        const shop = Array.isArray(product.shops) ? product.shops[0] : product.shops;

        if (shop?.owner_id !== user.id) {
            return { status: 'error', message: 'You do not have permission to delete this product.' };
        }

        const { error: deleteError } = await supabase.from('products').delete().eq('id', productId);

        if (deleteError) {
            throw deleteError;
        }
        
        // If there are images, attempt to delete them from storage.
        if (product.image_urls && product.image_urls.length > 0) {
            const supabaseAdmin = createAdminClient();
            const filePaths = product.image_urls.map(url => {
                const parts = new URL(url).pathname.split('/products/');
                return parts[1];
            }).filter(Boolean);

            if (filePaths.length > 0) {
                const { error: storageError } = await supabaseAdmin.storage
                    .from('products')
                    .remove(filePaths);
                
                if (storageError) {
                    // Log the error but don't fail the whole operation,
                    // as the DB record is already deleted.
                    console.error("Failed to delete product images from storage:", storageError);
                }
            }
        }

        revalidatePath('/home/my-products');
        revalidatePath(`/shop/${product.shop_id}`);
        revalidatePath('/home');
        return { status: 'success', message: 'Product deleted.' };

    } catch (error: any) {
        console.error("Error deleting product:", error);
        return { status: 'error', message: 'Failed to delete product.' };
    }
}
