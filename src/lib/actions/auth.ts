
'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { uploadImage } from './image';
import { revalidatePath } from 'next/cache';
import { signupSchema } from '@/lib/types';
import { NextRequest } from 'next/server';
import { createAdminClient } from '../supabase/admin';

const loginSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
});

export async function login(prevState: any, formData: FormData) {
  const supabase = createClient();
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    const errorMessage = parsed.error.issues.map(issue => issue.message).join(' ');
    return { status: 'error', message: errorMessage };
  }

  const { email, password } = parsed.data;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.message.includes('Invalid login credentials')) {
      return { status: 'error', message: 'The email or password you entered is incorrect. Please try again.' };
    }
    return { status: 'error', message: error.message };
  }

  redirect('/home');
}

export async function signup(prevState: any, formData: FormData) {
  const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:9002').origin;
  const supabase = createClient();
  
  const formValues: { [key: string]: any } = {};
  for (const [key, value] of formData.entries()) {
      if (value instanceof File && value.size === 0) {
        // Don't include empty file inputs
      } else {
        formValues[key] = value;
      }
  }
  
  const parsed = signupSchema.safeParse(formValues);

  if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return { status: 'error', message: `${firstError.path.join('.')}: ${firstError.message}` };
  }

  const { email, password, role, username, phone, public_email, avatar } = parsed.data;
  let avatar_url: string | undefined = undefined;
  
  const adminSupabase = createAdminClient();

  const { data: existingProfileByUsername } = await supabase
    .from('profiles')
    .select('username')
    .eq('username', username)
    .single();

  if (existingProfileByUsername) {
    return { status: 'error', message: 'This username is already taken. Please choose another one.' };
  }
  
  const { data: { users } } = await adminSupabase.auth.admin.listUsers({ email });
  if (users && users.length > 0) {
    return { status: 'error', message: 'A user with this email address is already registered. Please try logging in.' };
  }

  if (avatar) {
      const avatarFormData = new FormData();
      avatarFormData.append('file', avatar);
      const uploadResult = await uploadImage(avatarFormData, 'avatars');
      if (uploadResult.status === 'error') {
          return { status: 'error', message: `Image upload failed: ${uploadResult.message}` };
      }
      avatar_url = uploadResult.url;
  }

  const { data: { user }, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/home`,
    },
  });

   if (signUpError) {
     return { status: 'error', message: signUpError.message };
   }
   
   if (!user) {
    return { status: 'error', message: 'Could not create user. Please try again.' };
   }

    const { error: profileError } = await supabase.from('profiles').insert({
        id: user.id,
        username,
        role,
        phone,
        public_email,
        avatar_url,
    });

    if (profileError) {
        console.error('Error creating profile:', profileError);
        await adminSupabase.auth.admin.deleteUser(user.id);
        return { status: 'error', message: 'Could not save profile information. Please try again.' };
    }

  return { status: 'success', message: 'Check your email to confirm your account.' };
}


export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

export async function completeProfile(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return redirect('/login');
    }

    const parsed = z.object({
        role: z.enum(['consumer', 'retailer', 'wholesaler']),
    }).safeParse(Object.fromEntries(formData));

    if (!parsed.success) {
        return { message: 'Please select a role.' };
    }

    const { role } = parsed.data;
    
    const { error } = await supabase
        .from('profiles')
        .update({ role: role })
        .eq('id', user.id);
    
    if (error) {
        console.error("Error updating profile:", error);
        return { message: 'Could not update your profile. Please try again.' };
    }

    redirect('/home');
}

const profileUpdateSchema = z.object({
    username: z.string().min(3, 'Username must be at least 3 characters.').max(20, 'Username must be 20 characters or less.'),
    avatar: z.instanceof(File).optional(),
    default_latitude: z.coerce.number().optional(),
    default_longitude: z.coerce.number().optional(),
});

export async function updateProfile(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in.' };
    }
    
    const formValues: { [key: string]: any } = {};
    for (const [key, value] of formData.entries()) {
        if (value instanceof File && value.size === 0) {
        } else {
            formValues[key] = value;
        }
    }
    
    const parsed = profileUpdateSchema.safeParse(formValues);

    if (!parsed.success) {
        return { status: 'error', message: 'Invalid form data.' };
    }
    
    const { username, avatar, ...profileData } = parsed.data;
    let avatar_url: string | undefined = undefined;

    const { data: currentProfile } = await supabase.from('profiles').select('username').eq('id', user.id).single();
    if (currentProfile?.username !== username) {
        const { data: existingProfile } = await supabase
            .from('profiles')
            .select('username')
            .eq('username', username)
            .single();
        if (existingProfile) {
            return { status: 'error', message: 'This username is already taken.' };
        }
    }

    if (avatar) {
        const avatarFormData = new FormData();
        avatarFormData.append('file', avatar);
        const uploadResult = await uploadImage(avatarFormData, `avatars/${user.id}`);
        if (uploadResult.status === 'error') {
            return { status: 'error', message: `Image upload failed: ${uploadResult.message}` };
        }
        avatar_url = uploadResult.url;
    }

    const { error } = await supabase
        .from('profiles')
        .update({ username, ...profileData, ...(avatar_url && { avatar_url }) })
        .eq('id', user.id);

    if (error) {
        console.error("Error updating profile:", error);
        return { status: 'error', message: 'Failed to update your profile.' };
    }
    
    revalidatePath('/home/my-profile');
    revalidatePath('/home');

    return { status: 'success', message: 'Profile updated successfully!' };
}

export async function updateAvatar(formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in.' };
    }

    const imageResult = await uploadImage(formData, `avatars/${user.id}`);

    if (imageResult.status === 'error') {
        return imageResult;
    }

    const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: imageResult.url })
        .eq('id', user.id);

    if (error) {
        console.error("Error updating avatar:", error);
        return { status: 'error', message: 'Failed to update your avatar.' };
    }
    
    revalidatePath('/home');
    revalidatePath('/home/my-profile');

    return { status: 'success', message: 'Avatar updated successfully!', url: imageResult.url };
}

export async function uploadAvatar(formData: FormData) {
    const imageResult = await uploadImage(formData, 'avatars');

    if (imageResult.status === 'error') {
        return imageResult;
    }
    
    return { status: 'success', message: 'Avatar ready.', url: imageResult.url };
}
