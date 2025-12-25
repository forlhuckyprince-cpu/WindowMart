
'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { uploadImage } from './image';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';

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
  
  // This case handles when a user tries to sign up with an email that already exists but isn't confirmed yet.
  // Supabase sends a new confirmation email. We don't need to create a profile since it should already exist.
  if (authData.user && authData.user.identities && authData.user.identities.length === 0) {
    return { status: 'success', message: 'A user with this email already exists. We have sent a new confirmation link to your email.' };
  }

  // Step 2: Immediately create the corresponding profile row.
  // This runs right after the user is created, linking them by their new ID.
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({ id: authData.user.id });

  if (profileError) {
      console.error('Error creating profile:', profileError);
      // Even if profile creation fails, the auth user was created.
      // Inform the user, but log the error for debugging.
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

const profileUpdateSchema = z.object({
    username: z.string().min(3, 'Username must be at least 3 characters.').max(20, 'Username must be 20 characters or less.'),
    default_latitude: z.coerce.number().optional(),
    default_longitude: z.coerce.number().optional(),
    avatar: z.instanceof(File).optional(),
});

export async function updateProfile(prevState: any, formData: FormData) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error', message: 'You must be logged in.' };
    }
    
    const imageFile = formData.get('avatar') as File | null;
    const parsed = profileUpdateSchema.safeParse({
        username: formData.get('username'),
        default_latitude: formData.get('default_latitude'),
        default_longitude: formData.get('default_longitude'),
        ...(imageFile && imageFile.size > 0 && { avatar: imageFile }),
    });


    if (!parsed.success) {
        return { status: 'error', message: 'Invalid form data.' };
    }
    
    const { avatar, ...profileData } = parsed.data;
    let avatarUrl: string | undefined;

    if (avatar) {
        const uploadResult = await uploadImage(avatar, 'avatars');
        if (uploadResult.status === 'error') {
            return { status: 'error', message: `Image upload failed: ${uploadResult.message}` };
        }
        avatarUrl = uploadResult.url;
    }

    const { data: currentProfile } = await supabase.from('profiles').select('username').eq('id', user.id).single();
    if (currentProfile?.username !== profileData.username) {
        const { data: existingProfile } = await supabase
            .from('profiles')
            .select('username')
            .eq('username', profileData.username)
            .single();
        if (existingProfile) {
            return { status: 'error', message: 'This username is already taken.' };
        }
    }

    const { error } = await supabase
        .from('profiles')
        .update({ 
            ...profileData,
            ...(avatarUrl && { avatar_url: avatarUrl }),
        })
        .eq('id', user.id);

    if (error) {
        console.error("Error updating profile:", error);
        return { status: 'error', message: 'Failed to update your profile.' };
    }
    
    revalidatePath('/home/my-profile');
    revalidatePath('/home');

    return { status: 'success', message: 'Profile updated successfully!' };
}

export async function updateAvatar(file: File) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { status: 'error' as const, message: 'You must be logged in.' };
    }

    const uploadResult = await uploadImage(file, 'avatars');
    if (uploadResult.status === 'error') {
        return { status: 'error' as const, message: uploadResult.message };
    }

    const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: uploadResult.url })
        .eq('id', user.id);
    
    if (error) {
        console.error('Error updating avatar:', error);
        return { status: 'error' as const, message: 'Failed to update avatar URL.' };
    }

    revalidatePath('/home');
    return { status: 'success' as const, message: 'Avatar updated!' };
}

    

    