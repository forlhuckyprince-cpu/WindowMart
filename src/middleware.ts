import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  const { data: { session } } = await supabase.auth.getSession();

  const { pathname } = request.nextUrl;

  // Define public routes that do not require authentication
  const publicRoutes = ['/login', '/signup', '/auth/callback'];
  
  // Define routes that should be accessible to everyone, logged in or not
  const accessibleRoutes = ['/home', '/shop', '/map'];

  // The root is also accessible to everyone
  if (pathname === '/') {
    return response;
  }

  // Check if the current route is one of the generally accessible routes
  const isAccessible = accessibleRoutes.some(route => pathname.startsWith(route));
  if (isAccessible) {
    return response;
  }
  
  // Check if the current route is a public authentication route
  const isPublicAuthRoute = publicRoutes.some(route => pathname.startsWith(route));

  // If the user is logged in, handle redirects away from auth pages
  if (session) {
    if (isPublicAuthRoute) {
      // Redirect logged-in users away from login/signup
      return NextResponse.redirect(new URL('/home', request.url));
    }
    // If logged in and not an auth route, allow access
    return response;
  }

  // If user is not logged in and is trying to access a non-public, non-accessible route, redirect to login
  if (!session && !isPublicAuthRoute && !isAccessible) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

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
