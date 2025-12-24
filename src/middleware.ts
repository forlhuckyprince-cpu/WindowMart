import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  const { data: { session } } = await supabase.auth.getSession();

  const { pathname } = request.nextUrl;

  // --- Define Route Categories ---

  // 1. Public routes that do not require authentication at all
  const publicRoutes = ['/login', '/signup', '/auth/callback'];

  // 2. Publicly accessible content routes (guests can see, but features might be limited)
  const contentRoutes = ['/home', '/shop', '/map'];

  // 3. Protected routes that require a user to be logged in
  const protectedRoutes = ['/home/my-shop', '/home/my-products', '/signup/complete-profile'];


  // --- Middleware Logic ---

  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));
  const isContentRoute = contentRoutes.some(route => pathname.startsWith(route));
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));

  // Allow access to the root page (splash screen)
  if (pathname === '/') {
    return response;
  }

  // If user is logged in
  if (session) {
    // If they try to access a public auth route (like /login), redirect to home
    if (isPublicRoute) {
      return NextResponse.redirect(new URL('/home', request.url));
    }
    // Allow access to all other routes (content and protected)
    return response;
  }

  // If user is NOT logged in
  if (!session) {
    // If they try to access a protected route, redirect to login
    if (isProtectedRoute) {
        const redirectUrl = new URL('/login', request.url);
        redirectUrl.searchParams.set('next', pathname); // Remember where they wanted to go
        return NextResponse.redirect(redirectUrl);
    }
    // Allow access to public auth routes and content routes
    if (isPublicRoute || isContentRoute) {
        return response;
    }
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
