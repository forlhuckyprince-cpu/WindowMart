
'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const imageSchema = z.object({
    file: z.instanceof(File)
      .refine(file => file.size > 0, 'File is required.'),
});

export async function uploadImage(formData: FormData, folder = 'uploads') {
  const supabase = createClient();
  
  const file = formData.get('file') as File;
  const validation = imageSchema.safeParse({ file });

  if (!validation.success) {
    return { status: 'error', message: validation.error.errors[0].message };
  }
  
  if (!file) {
    return { status: 'error', message: 'No file provided.' };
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
    return { status: 'error', message: 'Failed to upload image to storage.' };
  }

  const { data: { publicUrl } } = supabase.storage.from(bucketName).getPublicUrl(filePath);

  return { status: 'success', message: 'Image uploaded.', url: publicUrl };
}
