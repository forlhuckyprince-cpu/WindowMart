
import { type NextRequest, NextResponse } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

export async function middleware(request: NextRequest) {
  const { supabase, response } = createMiddlewareClient(request);

  // Refresh session if expired - this will refresh the token and update the cookie
  const { data: { session } } = await supabase.auth.getSession();

  const { pathname } = request.nextUrl;
  
  // Define public routes that don't require authentication
  const publicRoutes = ['/', '/login', '/signup', '/auth/callback', '/signup/complete-profile'];

  const isPublicRoute = publicRoutes.some(route => {
    if (route.endsWith('*')) {
      return pathname.startsWith(route.slice(0, -1));
    }
    return pathname === route;
  });

  // If the user is on a public route, no action is needed
  if (isPublicRoute) {
    // But if a logged-in user tries to visit the root landing page, redirect them to their dashboard
    if (session && pathname === '/') {
        return NextResponse.redirect(new URL('/home', request.url));
    }
    return response;
  }

  // If the user is not logged in and trying to access a protected route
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
