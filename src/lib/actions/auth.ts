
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

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['consumer', 'retailer', 'wholesaler']),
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
    return { message: 'Invalid form data. Please check your entries and try again.' };
  }

  const { email, password, role } = parsed.data;

  const { error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role: role,
      },
      emailRedirectTo: `${new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:9002').origin}/auth/callback`,
    },
  });

   if (signUpError) {
     if (signUpError.message.includes('already registered')) {
        return { message: 'A user with this email address is already registered. Please try logging in.' };
     }
     return { message: signUpError.message };
  }

  return redirect('/login?message=Check your email to confirm your account.');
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
    
    // Revalidate paths where avatar is shown
    revalidatePath('/home');
    revalidatePath('/dashboard');

    return { status: 'success', message: 'Avatar updated successfully!' };
}
