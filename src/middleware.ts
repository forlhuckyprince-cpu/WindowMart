import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  const { data: { session } } = await supabase.auth.getSession();

  const { pathname } = request.nextUrl;

  // These routes are public and do not require authentication.
  const publicRoutes = ['/login', '/signup', '/auth/callback'];

  // The root page is public.
  if (pathname === '/') {
    return response;
  }
  
  // If the user is logged in and tries to access a public auth page, redirect to the dashboard.
  if (session && publicRoutes.some(path => pathname.startsWith(path))) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url);
  }

  // If the user is not logged in and trying to access a protected route, redirect to login.
  // The root path is excluded from this.
  if (!session && !publicRoutes.some(path => pathname.startsWith(path)) && pathname !== '/') {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url);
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
