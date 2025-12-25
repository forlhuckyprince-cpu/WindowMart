
'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB

const imageSchema = z.object({
    file: z.instanceof(File)
      .refine(file => file.size > 0, 'File is required.')
      .refine(file => file.size <= MAX_FILE_SIZE, `File size must be less than 4MB.`),
});

export async function uploadImage(formData: FormData) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', message: 'You must be logged in to upload images.' };
  }
  
  const file = formData.get('file') as File;
  const validation = imageSchema.safeParse({ file });

  if (!validation.success) {
    return { status: 'error', message: validation.error.errors[0].message };
  }
  
  if (!file) {
    return { status: 'error', message: 'No file provided.' };
  }

  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}-${Date.now()}.${fileExt}`;
  const filePath = fileName;

  const { error } = await supabase.storage
    .from('uploads')
    .upload(filePath, file);

  if (error) {
    console.error('Supabase upload error:', error);
    return { status: 'error', message: 'Failed to upload image to storage.' };
  }

  const { data: { publicUrl } } = supabase.storage.from('uploads').getPublicUrl(filePath);

  // Correction: The publicUrl from Supabase might contain `/render/raw` which needs to be removed for direct image embedding.
  const correctedUrl = publicUrl.replace('/render/raw', '');

  return { status: 'success', message: 'Image uploaded.', url: correctedUrl };
}
