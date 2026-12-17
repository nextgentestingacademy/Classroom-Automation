import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from './lib/supabase/middleware';
import { resolveUserFromClaims } from './lib/auth/session';
import { isInstituteAdmin, isFaculty } from './lib/auth/roles';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (process.env.NODE_ENV !== 'production' && process.env.AUTH_BYPASS_DEV === 'true') {
    return NextResponse.next();
  }

  // 1. Refresh Supabase session
  const { supabaseResponse, user } = await updateSession(request);

  // Define route classifications
  const isPublicRoute =
    pathname === '/' ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/auth/callback') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/public') ||
    pathname.includes('.'); // Static files (favicon, images, etc.)

  const isProtectedRoute =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/faculty') ||
    pathname.startsWith('/participant');

  // 2. Unauthenticated user accessing protected route
  if (!user && isProtectedRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('returnUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Authenticated user accessing /login
  if (user && pathname.startsWith('/login')) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = '/dashboard';
    return NextResponse.redirect(dashboardUrl);
  }

  // 4. Role-based Route Protection
  if (user) {
    const authenticatedUser = resolveUserFromClaims({
      id: user.id,
      email: user.email,
      app_metadata: user.app_metadata,
      user_metadata: user.user_metadata,
    });

    if (authenticatedUser) {
      // /admin requires SUPER_ADMIN or INSTITUTE_ADMIN
      if (pathname.startsWith('/admin') && !isInstituteAdmin(authenticatedUser.role)) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = '/dashboard';
        redirectUrl.searchParams.set('error', 'unauthorized_admin');
        return NextResponse.redirect(redirectUrl);
      }

      // /faculty requires FACULTY, INSTITUTE_ADMIN, or SUPER_ADMIN
      if (pathname.startsWith('/faculty') && !isFaculty(authenticatedUser.role)) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = '/dashboard';
        redirectUrl.searchParams.set('error', 'unauthorized_faculty');
        return NextResponse.redirect(redirectUrl);
      }
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images / svg / static assets
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
