
'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const fileSchema = z.instanceof(File).refine(file => file.size > 0, 'File is required.');

export async function uploadImage(file: File, folder = 'uploads') {
  const supabase = createClient();
  
  const validation = fileSchema.safeParse(file);

  if (!validation.success) {
    return { status: 'error' as const, message: validation.error.errors[0].message };
  }

  const fileExt = file.name.split('.').pop();
  const fileName = `${Math.random()}-${Date.now()}.${fileExt}`;
  const filePath = `${folder}/${fileName}`;
  const bucketName = 'uploads';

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
