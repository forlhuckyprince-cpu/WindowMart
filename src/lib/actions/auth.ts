'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { UserRole } from '../types';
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
      data: {
        role: role,
      },
    },
  });

  if (signUpError) {
     return { message: signUpError.message };
  }

  // The database trigger will now handle profile creation.
  // We just need to inform the user to check their email.
  return { message: 'Check your email to confirm your account.' };
}


export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
