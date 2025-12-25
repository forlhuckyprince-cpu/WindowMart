
'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const fileSchema = z.instanceof(File).refine(file => file.size > 0, 'File is required.');

type BucketName = 'avatars' | 'shops' | 'products';

export async function uploadImage(file: File, bucketName: BucketName) {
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
  // Construct a file path that includes the user's ID for organization and security.
  const filePath = `${user.id}/${bucketName}/${Date.now()}.${fileExt}`;

  const { error } = await supabase.storage
    .from(bucketName)
    .upload(filePath, file);

  if (error) {
    console.error('Supabase upload error:', error);
    return { status: 'error' as const, message: 'Failed to upload image to storage.' };
  }

  const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(filePath);

  return { status: 'success' as const, message: 'Image uploaded.', url: publicUrl };
}
