
import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  const { data: { session } } = await supabase.auth.getSession();

  const { pathname } = request.nextUrl;
  
  // Define all routes that are accessible to unauthenticated users
  const publicRoutes = [
    '/', // The root landing page
    '/login',
    '/signup',
    '/auth/callback',
    // Any other public pages like /about, /contact, etc. would go here
  ];
  
  // The new onboarding page should only be seen by unauthenticated users.
  // If a logged-in user hits the root, redirect them to their home.
  if (session && pathname === '/') {
      return NextResponse.redirect(new URL('/home', request.url));
  }
  
  const isPublicRoute = publicRoutes.some(path => pathname === path || (path !== '/' && pathname.startsWith(path)));
  
  // If user is logged in, check if their profile is complete.
  if (session) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();
        
      // If profile is incomplete (no role) and they are not trying to complete it, redirect them.
      if (profile?.role === null && pathname !== '/signup/complete-profile') {
          return NextResponse.redirect(new URL('/signup/complete-profile', request.url));
      }
  }

  // If the route is public, allow access.
  if (isPublicRoute) {
    return response;
  }
  
  // If the user is not logged in and trying to access a non-public (protected) route,
  // redirect them to the login page.
  if (!session) {
    const redirectUrl = new URL('/login', request.url);
    redirectUrl.searchParams.set('next', pathname); // Remember where they wanted to go
    return NextResponse.redirect(redirectUrl);
  }
  
  // If a logged in user is trying to access old dashboard routes, redirect them
  if (pathname.startsWith('/dashboard')) {
    const newPath = pathname.replace('/dashboard', '/home');
    return NextResponse.redirect(new URL(newPath, request.url));
  }

  // If all checks pass, allow the request to proceed
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
