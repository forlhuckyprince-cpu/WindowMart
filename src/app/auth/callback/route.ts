import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// This route is no longer used by the primary Supabase auth flow.
// The primary flow is handled by `src/auth/callback/route.ts`.
// This file is kept to prevent breaking old email links but should be considered deprecated.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/home';

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/login?error=Could not authenticate user`);
}
