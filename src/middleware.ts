import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  const { data: { session } } = await supabase.auth.getSession();

  const { pathname } = request.nextUrl;

  // Public routes that do not require authentication
  const publicRoutes = ['/', '/login', '/signup', '/auth/callback', '/home', '/shop', '/map'];

  // Check if the current path is a public route or a dynamic public route
  const isPublic = publicRoutes.some(route => 
    pathname.startsWith(route) && (pathname === route || pathname.startsWith(`${route}/`))
  ) || pathname === '/';


  // If the path is public, let them through.
  if (isPublic) {
    // But if a logged-in user tries to see login/signup, redirect to home.
    if (session && (pathname === '/login' || pathname === '/signup')) {
        const url = request.nextUrl.clone()
        url.pathname = '/home'
        return NextResponse.redirect(url);
    }
    return response;
  }

  // If the user is not logged in and trying to access any non-public route,
  // redirect them to the login page.
  if (!session) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url);
  }
  
  // If the user is logged in, allow them to proceed to the requested page.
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
