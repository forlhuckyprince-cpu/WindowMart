import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  // if "next" is in param, use it as the redirect URL, otherwise default to home
  const next = searchParams.get('next');

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // After successful authentication, check if the profile is complete.
      // The middleware will handle the redirect to /signup/complete-profile if needed.
      return NextResponse.redirect(`${origin}/home?login_success=true`);
    }
  }

  console.error("Authentication error: Could not exchange code for session");
  // If there's an error or no code, redirect to an error page
  return NextResponse.redirect(`${origin}/login?error=Authentication failed. Please try again.`);
}

    