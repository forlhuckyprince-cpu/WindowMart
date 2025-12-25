import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  await supabase.auth.getSession();

  const { pathname } = request.nextUrl;
  
  // --- Define Route Categories ---

  // 1. Auth routes are for logging in and signing up.
  const authRoutes = ['/login', '/signup', '/auth/callback', '/signup/complete-profile'];

  // 2. Protected routes that require a user to be logged in.
  // Viewing any shop/product data now requires login.
  const protectedRoutes = [
    '/home', 
    '/shop', 
    '/map',
    '/dashboard' // Legacy, will be redirected
  ];

  // --- Middleware Logic ---

  const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isRoot = pathname === '/';

  // Allow access to the root page (splash screen)
  if (isRoot) {
    return response;
  }
  
  const { data: { session } } = await supabase.auth.getSession();

  if (session) {
    // If user is logged in, redirect them from auth routes to home
    if (isAuthRoute) {
        return NextResponse.redirect(new URL('/home', request.url));
    }
     // Redirect from old dashboard to new home structure
    if (pathname.startsWith('/dashboard')) {
        const newPath = pathname.replace('/dashboard', '/home');
        return NextResponse.redirect(new URL(newPath, request.url));
    }

  } else {
    // If user is NOT logged in and tries to access a protected route, redirect to login
    if (isProtectedRoute) {
        const redirectUrl = new URL('/login', request.url);
        redirectUrl.searchParams.set('next', pathname); // Remember where they wanted to go
        return NextResponse.redirect(redirectUrl);
    }
  }

  // Allow access to all other routes (e.g. public API endpoints if any are added)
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
