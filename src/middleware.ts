
import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  const { data: { session } } = await supabase.auth.getSession();

  const { pathname } = request.nextUrl;
  
  // --- Define Route Categories ---
  const authRoutes = ['/login', '/signup', '/auth/callback', '/signup/complete-profile'];
  // Exact protected routes
  const protectedRoutes = ['/home', '/shop', '/map', '/home/my-profile', '/home/my-shop', '/home/my-products', '/home/favorites', '/home/shops-map'];
  const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));
  // Check if it's a protected route or a dynamic sub-route of one (e.g., /shop/123)
  const isProtectedRoute = protectedRoutes.some(p => pathname.startsWith(p));
  const isRoot = pathname === '/';

  if (!session) {
    // If user is not logged in:
    // Allow access ONLY to the root landing page and auth routes.
    if (isRoot || isAuthRoute) {
      return response;
    }
    
    // For any other route, redirect to login.
    const redirectUrl = new URL('/login', request.url);
    if (isProtectedRoute) {
        redirectUrl.searchParams.set('next', pathname); // Remember where they wanted to go
    }
    return NextResponse.redirect(redirectUrl);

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

  // Allow all other paths by default if logic hasn't redirected yet.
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
