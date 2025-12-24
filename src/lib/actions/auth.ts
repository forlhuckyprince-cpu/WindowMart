'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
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

  // Temporary workaround: Disable email confirmation to avoid setup issues.
  const { error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:9002').origin}/auth/callback`,
      data: {
        role: role,
      },
      // This is the important part for the workaround
      email_confirm: false,
    },
  });

  if (signUpError) {
     if (signUpError.message.includes('already registered')) {
        return { message: 'A user with this email address is already registered. Please try logging in.' };
     }
     return { message: signUpError.message };
  }

  // Since email confirmation is disabled, the user is created and logged in.
  // We can redirect them directly to the dashboard.
  return redirect('/dashboard?animation=true');
}


export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
