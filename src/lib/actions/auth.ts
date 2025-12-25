
'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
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
    if (error.message.includes('Email not confirmed')) {
      return { status: 'error', message: 'Please confirm your email address before logging in.' };
    }
    if (error.message.includes('Invalid login credentials')) {
      return { status: 'error', message: 'The email or password you entered is incorrect. Please try again.' };
    }
    return { status: 'error', message: error.message };
  }

  // This check will be handled by middleware, but good to have a fallback.
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single();

  if (!profile || !profile.role) {
    redirect('/signup/complete-profile');
  }

  redirect('/home?login_success=true');
}

const simpleSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export async function signup(prevState: any, formData: FormData) {
  const supabase = createClient();
  const parsed = simpleSignupSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return { status: 'error', message: `${firstError.path.join('.')}: ${firstError.message}` };
  }

  const { email, password } = parsed.data;
  
  const redirectURL = `${new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:9002').origin}/auth/callback`;

  // Step 1: Create the user in the authentication system.
  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: redirectURL,
    }
  });

  if (signUpError) {
    if (signUpError.message.includes('User already registered')) {
        return { status: 'error', message: 'A user with this email is already registered. Please try logging in.' };
    }
    console.error('Signup error:', signUpError);
    return { status: 'error', message: `Could not authenticate user: ${signUpError.message}` };
  }

  if (!authData.user) {
      return { status: 'error', message: 'User was not created. Please try again.' };
  }
  
  if (authData.user && authData.user.identities && authData.user.identities.length === 0) {
    const { error: profileError } = await supabase.from('profiles').upsert({ id: authData.user.id }, { onConflict: 'id' });
    if (profileError) console.error("Error ensuring profile exists on re-signup:", profileError);

    return { status: 'success', message: 'A user with this email already exists. We have sent a new confirmation link to your email.' };
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .insert({ id: authData.user.id, role: null, username: null });

  if (profileError) {
      console.error('Error creating profile:', profileError);
      return { status: 'error', message: `Your account was created, but we couldn't set up your profile. Error: ${profileError.message}` };
  }
  
  return { status: 'success', message: 'Check your email to continue the sign up process' };
}


export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

const completeProfileSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters.").max(20, "Username cannot be more than 20 characters."),
  role: z.enum(['consumer', 'retailer', 'wholesaler']),
  phone: z.string().optional(),
  public_email: z.string().email({ message: "Please enter a valid email."}).optional().or(z.literal('')),
  default_latitude: z.coerce.number().optional(),
  default_longitude: z.coerce.number().optional(),
}).refine(data => {
    if ((data.role === 'retailer' || data.role === 'wholesaler') && !data.phone) {
        return false;
    }
    return true;
}, {
    message: 'Phone number is required for sellers.',
    path: ['phone'],
});


export async function completeProfile(prevState: any, formData: FormData) {
    const supabase = createClient();
    
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'User not found. Please try logging in again.' };
    }

    const parsed = completeProfileSchema.safeParse(Object.fromEntries(formData));

    if (!parsed.success) {
        const firstError = parsed.error.issues[0];
        return { status: 'error', message: `${firstError.path.join('.')}: ${firstError.message}` };
    }

    const { username, role, phone, public_email, default_latitude, default_longitude } = parsed.data;

    const { data: existingProfile } = await supabase.from('profiles').select('username').eq('username', username).not('id', 'eq', user.id).single();
    if (existingProfile) {
        return { status: 'error', message: 'This username is already taken. Please choose another one.' };
    }
    
    const { error } = await supabase
        .from('profiles')
        .update({ username, role, phone, public_email, default_latitude, default_longitude })
        .eq('id', user.id);
    
    if (error) {
        console.error("Error updating profile:", error);
        return { status: 'error', message: 'Could not save your profile. Please try again.' };
    }

    redirect('/home');
}

const avatarUpdateSchema = z.object({
    avatar: z.instanceof(File).refine(file => file.size > 0, 'Please select a file.'),
});

export async function updateAvatar(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in to update your avatar.' };
    }

    const parsed = avatarUpdateSchema.safeParse({ avatar: formData.get('avatar') });

    if (!parsed.success) {
        return { status: 'error', message: 'Invalid file. Please select an image.' };
    }

    const { avatar } = parsed.data;

    try {
        const supabaseAdmin = createAdminClient();
        const fileExt = avatar.name.split('.').pop();
        const filePath = `${user.id}/avatar.${fileExt}`;
        const buffer = Buffer.from(await avatar.arrayBuffer());

        const { error: uploadError } = await supabaseAdmin.storage
            .from('avatars')
            .upload(filePath, buffer, {
                contentType: avatar.type,
                upsert: true,
            });

        if (uploadError) {
            throw uploadError;
        }

        const { data: urlData } = supabaseAdmin.storage
            .from('avatars')
            .getPublicUrl(filePath);

        const avatar_url = `${urlData.publicUrl}?t=${new Date().getTime()}`;

        const { error: dbError } = await supabase
            .from('profiles')
            .update({ avatar_url })
            .eq('id', user.id);

        if (dbError) {
            throw dbError;
        }

        revalidatePath('/home/my-profile', 'layout');
        revalidatePath('/home', 'layout');

        return { status: 'success', message: 'Avatar updated successfully!' };
    } catch (error: any) {
        console.error('Error updating avatar:', error);
        return { status: 'error', message: `Failed to update avatar: ${error.message}` };
    }
}


const profileUpdateSchema = z.object({
    username: z.string().min(3, 'Username must be at least 3 characters.').max(20, 'Username must be 20 characters or less.'),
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
        return { status: 'error', message: `Invalid form data: ${JSON.stringify(parsed.error.flatten().fieldErrors)}` };
    }
    
    const profileData = parsed.data;

    const { data: currentProfile } = await supabase.from('profiles').select('username').eq('id', user.id).single();
    if (currentProfile?.username !== profileData.username) {
        const { data: existingProfile } = await supabase
            .from('profiles')
            .select('username')
            .eq('username', profileData.username)
            .not('id', 'eq', user.id)
            .single();
        if (existingProfile) {
            return { status: 'error', message: 'This username is already taken.' };
        }
    }

    const { error } = await supabase
        .from('profiles')
        .update(profileData)
        .eq('id', user.id);

    if (error) {
        console.error("Error updating profile:", error);
        return { status: 'error', message: 'Failed to update your profile.' };
    }
    
    revalidatePath('/home/my-profile', 'layout');
    revalidatePath('/home', 'layout');

    return { status: 'success', message: 'Profile updated successfully!' };
}
