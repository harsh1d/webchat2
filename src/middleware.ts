import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from './lib/jwt';

// Routes that require authentication
const protectedRoutes = ['/chats', '/chat'];

// Routes that should redirect to chats if already authenticated
const authRoutes = ['/', '/verify'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('auth-token')?.value;

  // Check if route is protected
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isAuthRoute = authRoutes.some(route => pathname === route);

  // Verify token if it exists
  let userId: string | null = null;
  if (token) {
    const payload = await verifyToken(token);
    userId = payload?.userId || null;
  }

  // Redirect to login if accessing protected route without valid token
  if (isProtectedRoute && !userId) {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }

  // Redirect to chats if accessing auth routes with valid token
  if (isAuthRoute && userId) {
    const url = request.nextUrl.clone();
    url.pathname = '/chats';
    return NextResponse.redirect(url);
  }

  // Add user ID to headers for API routes
  if (pathname.startsWith('/api') && userId) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', userId);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*).* )',
  ],
};
