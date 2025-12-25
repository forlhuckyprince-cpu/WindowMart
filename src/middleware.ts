
import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  const { data: { session } } = await supabase.auth.getSession();

  const { pathname } = request.nextUrl;
  
  // --- Define Route Categories ---
  const authRoutes = ['/login', '/signup', '/auth/callback', '/signup/complete-profile'];
  const protectedRoutes = ['/home', '/shop', '/map'];
  const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isRoot = pathname === '/';

  if (!session) {
    // If user is not logged in:
    // Allow access to the root landing page.
    if (isRoot) {
      return response;
    }
    // If they try to access a protected route, redirect them to login.
    if (isProtectedRoute) {
        const redirectUrl = new URL('/login', request.url);
        redirectUrl.searchParams.set('next', pathname); // Remember where they wanted to go
        return NextResponse.redirect(redirectUrl);
    }
  } else {
    // If user is logged in:
    // Redirect them from auth routes to the main app dashboard.
    if (isAuthRoute) {
        return NextResponse.redirect(new URL('/home', request.url));
    }
    // If they visit the root landing page, redirect them into the app.
    if (isRoot) {
        return NextResponse.redirect(new URL('/home', request.url));
    }
    // Legacy dashboard redirect
    if (pathname.startsWith('/dashboard')) {
        const newPath = pathname.replace('/dashboard', '/home');
        return NextResponse.redirect(new URL(newPath, request.url));
    }
  }

  // Allow all other paths (e.g., public API routes, static assets)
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
