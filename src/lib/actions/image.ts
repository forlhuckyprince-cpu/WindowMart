
'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const fileSchema = z.instanceof(File).refine(file => file.size > 0, 'File is required.');

type BucketName = 'avatars' | 'shops' | 'products';

type UploadOptions = {
    entityId?: string; // e.g., product ID or shop ID
};

export async function uploadImage(file: File, bucketName: BucketName, options?: UploadOptions) {
  const supabase = createClient();
  
  const validation = fileSchema.safeParse(file);

  if (!validation.success) {
    return { status: 'error' as const, message: validation.error.errors[0].message };
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error' as const, message: 'User must be logged in to upload images.' };
  }

  const fileExt = file.name.split('.').pop();
  let filePath: string;

  switch(bucketName) {
    case 'avatars':
        filePath = `avatars/${user.id}/avatar.${fileExt}`;
        break;
    case 'shops':
        filePath = `shops/${user.id}/shop-image.${fileExt}`;
        break;
    case 'products':
        // For products, we need an entityId (shopId) and a unique name for the image
        if (!options?.entityId) {
             return { status: 'error' as const, message: 'Shop ID is required for product images.' };
        }
        filePath = `products/${options.entityId}/${user.id}/${Date.now()}.${fileExt}`;
        break;
    default:
        return { status: 'error' as const, message: 'Invalid bucket name.' };
  }


  const { error } = await supabase.storage
    .from(bucketName)
    .upload(filePath, file, {
        upsert: true // This will overwrite existing files, useful for avatars and shop images
    });

  if (error) {
    console.error('Supabase upload error:', error);
    return { status: 'error' as const, message: 'Failed to upload image to storage.' };
  }

  const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(filePath);

  return { status: 'success' as const, message: 'Image uploaded.', url: publicUrl };
}
