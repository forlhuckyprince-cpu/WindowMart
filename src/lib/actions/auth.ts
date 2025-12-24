'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { createAdminClient } from '../supabase/admin';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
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
    return { message: 'Invalid form data.' };
  }

  const { email, password } = parsed.data;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { message: error.message };
  }

  return redirect('/dashboard?animation=true');
}

export async function signup(prevState: any, formData: FormData) {
  const supabase = createClient();
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { message: 'Invalid form data.' };
  }

  const { email, password, role } = parsed.data;

  const { error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:9002').origin}/auth/callback`,
      data: {
        role: role,
      },
      email_confirm: false,
    },
  });

   if (signUpError) {
     if (signUpError.message.includes('already registered')) {
        return { message: 'A user with this email address is already registered. Please try logging in.' };
     }
     return { message: signUpError.message };
  }
  
  // Create profile for the new user, relying on the trigger.
  // The function `handle_new_user` will be triggered upon new user creation in `auth.users`
  // and will create a corresponding row in the `public.profiles` table.

  return redirect('/dashboard?animation=true');
}


export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

export async function signInWithGoogle() {
    const supabase = createClient();
    const origin = headers().get('origin');

    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: `${origin}/auth/callback`,
        },
    });

    if (error) {
        console.error('Error signing in with Google:', error);
        return redirect('/login?error=oauth_error');
    }
    
    if (data.url) {
        redirect(data.url);
    }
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
    
    // The trigger should have already created a profile row,
    // so we just need to update the role.
    const { error } = await supabase
        .from('profiles')
        .update({ role: role })
        .eq('id', user.id);
    
    if (error) {
        console.error("Error updating profile:", error);
        return { message: 'Could not update your profile. Please try again.' };
    }

    redirect('/dashboard?animation=true');
}
