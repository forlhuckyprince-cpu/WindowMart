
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

  // The complete profile page is a special case. We allow access to it,
  // but the page itself should protect against unauthenticated users
  // trying to complete a profile for someone else.
  if (pathname === '/signup/complete-profile') {
    if (!session) {
      // If no session, they can't complete a profile, so send to login.
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return response;
  }

  const isPublicRoute = publicRoutes.includes(pathname);

  // If a logged-in user visits the root landing page, redirect them to their dashboard.
  if (session && pathname === '/') {
      return NextResponse.redirect(new URL('/home', request.url));
  }

  // If the route is public, allow access for everyone.
  if (isPublicRoute) {
    return response;
  }
  
  if (session) {
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
      if (!profile?.role && pathname !== '/signup/complete-profile') {
          // If the user is logged in but has no role, they must complete their profile.
          return NextResponse.redirect(new URL('/signup/complete-profile', request.url));
      }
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
