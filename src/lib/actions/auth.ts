
'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { uploadImage } from './image';
import { revalidatePath } from 'next/cache';

const loginSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
});

export const signupSchema = z.object({
  username: z.string().min(3).max(20),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['consumer', 'retailer', 'wholesaler']),
  phone: z.string().optional(),
  public_email: z.string().email({ message: "Please enter a valid email."}).optional().or(z.literal('')),
}).refine(data => {
    if ((data.role === 'retailer' || data.role === 'wholesaler') && !data.phone) {
        return false;
    }
    return true;
}, {
    message: 'Phone number is required for sellers.',
    path: ['phone'],
});

export async function login(prevState: any, formData: FormData) {
  const supabase = createClient();
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    const errorMessage = parsed.error.issues.map(issue => issue.message).join(' ');
    return { message: errorMessage };
  }

  const { email, password } = parsed.data;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.message.includes('Invalid login credentials')) {
      return { message: 'The email or password you entered is incorrect. Please try again.' };
    }
    return { message: error.message };
  }

  return redirect('/home?login_success=true');
}

export async function signup(prevState: any, formData: FormData) {
  const supabase = createClient();
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return { message: `${firstError.path.join('.')}: ${firstError.message}` };
  }

  const { email, password, role, username, phone, public_email } = parsed.data;

  // Check if username is already taken
  const { data: existingProfile, error: usernameError } = await supabase
    .from('profiles')
    .select('username')
    .eq('username', username)
    .single();

  if (existingProfile) {
    return { message: 'This username is already taken. Please choose another one.' };
  }

  const { error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role: role,
        username: username,
        phone: phone,
        public_email: public_email,
      },
      emailRedirectTo: `${new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:9002').origin}/auth/callback?next=/home/my-profile`,
    },
  });

   if (signUpError) {
     if (signUpError.message.includes('already registered')) {
        return { message: 'A user with this email address is already registered. Please try logging in.' };
     }
     return { message: signUpError.message };
  }

  return redirect('/login?message=Check your email to confirm your account and complete your profile.');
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
    avatar_url: z.string().optional(),
    default_latitude: z.coerce.number().optional(),
    default_longitude: z.coerce.number().optional(),
});

export async function updateProfile(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in.' };
    }

    const parsed = profileUpdateSchema.safeParse(Object.fromEntries(formData));

    if (!parsed.success) {
        return { status: 'error', message: 'Invalid form data.' };
    }
    
    const { username, ...profileData } = parsed.data;

    // Check if username is being changed and if the new one is taken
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


    const { error } = await supabase
        .from('profiles')
        .update({ username, ...profileData })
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

    const imageResult = await uploadImage(formData);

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

    