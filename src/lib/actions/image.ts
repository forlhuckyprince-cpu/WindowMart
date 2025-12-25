
'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const imageSchema = z.object({
    file: z.instanceof(File).refine(file => file.size > 0, 'File is required.'),
});

export async function uploadImage(formData: FormData) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', message: 'You must be logged in to upload images.' };
  }
  
  const file = formData.get('file') as File;
  if (!file) {
    return { status: 'error', message: 'No file provided.' };
  }

  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}-${Date.now()}.${fileExt}`;
  const filePath = `public/${fileName}`;

  // Use the admin client to bypass RLS for bucket uploads
  const supabaseAdmin = createAdminClient();

  const { error } = await supabaseAdmin.storage
    .from('images')
    .upload(filePath, file);

  if (error) {
    console.error('Supabase upload error:', error);
    return { status: 'error', message: 'Failed to upload image to storage.' };
  }

  const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(filePath);

  return { status: 'success', message: 'Image uploaded.', url: publicUrl };
}
