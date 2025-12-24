import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  await supabase.auth.getSession();

  const { pathname } = request.nextUrl;
  const { data: { user } } = await supabase.auth.getUser();

  // --- Define Route Categories ---

  // 1. Auth routes
  const authRoutes = ['/login', '/signup', '/auth/callback', '/signup/complete-profile'];

  // 2. Publicly accessible content routes (guests can see them)
  const publicContentRoutes = ['/home', '/shop', '/map'];

  // 3. Protected routes that require a user to be logged in
  const protectedRoutes = ['/home/my-shop', '/home/my-products'];

  // --- Middleware Logic ---

  const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));
  const isPublicContentRoute = publicContentRoutes.some(route => pathname.startsWith(route));
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isRoot = pathname === '/';

  // Allow access to the root page (splash screen)
  if (isRoot) {
    return response;
  }
  
  if (user) {
    // If user is logged in, redirect them from auth routes to home
    if (isAuthRoute) {
        return NextResponse.redirect(new URL('/home', request.url));
    }
  } else {
    // If user is NOT logged in and tries to access a protected route, redirect to login
    if (isProtectedRoute) {
        const redirectUrl = new URL('/login', request.url);
        redirectUrl.searchParams.set('next', pathname); // Remember where they wanted to go
        return NextResponse.redirect(redirectUrl);
    }
  }

  // Allow access to all other routes (public content, unprotected pages, etc.)
  // This is the key change: we no longer redirect logged-in users away from public pages.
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
