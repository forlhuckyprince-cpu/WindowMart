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

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // emailRedirectTo: `${process.env.NEXT_PUBLIC_BASE_URL}/auth/callback`,
    },
  });

  if (signUpError) {
    // Supabase might return an error if email confirmation is required but not configured.
    // Let's check if the user exists anyway, which can happen in that scenario.
    if (signUpError.message.includes('confirmation') || signUpError.message.includes('already registered')) {
        const supabaseAdmin = createAdminClient();
        const { data: { users }, error: userError } = await supabaseAdmin.auth.admin.listUsers({ email });
        
        if (userError && !users.length) {
          return { message: userError.message };
        }
        const user = users[0];

        if (user) {
            const { error: profileError } = await supabase
              .from('profiles')
              .upsert({ id: user.id, role: role as UserRole });

            if (profileError) {
                await supabaseAdmin.auth.admin.deleteUser(user.id);
                return { message: `Could not create user profile: ${profileError.message}` };
            }
             // Manually sign in the user since confirmation is off
            await supabase.auth.signInWithPassword({ email, password });
            return redirect('/dashboard?animation=true');
        }
    }
    return { message: signUpError.message };
  }

  if (signUpData.user) {
    const supabaseAdmin = createAdminClient();
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({ id: signUpData.user.id, role: role as UserRole });
    
    if (profileError) {
      // If profile creation fails, we should ideally delete the user
      // or handle this more gracefully. For now, log and return error.
      await supabaseAdmin.auth.admin.deleteUser(signUpData.user.id);
      return { message: `Could not create user profile: ${profileError.message}` };
    }
  }

  // After a successful sign-up (even without email confirmation), we should log the user in.
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    return { message: `Signed up, but failed to log in: ${signInError.message}` };
  }

  return redirect('/dashboard?animation=true');
}


export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
