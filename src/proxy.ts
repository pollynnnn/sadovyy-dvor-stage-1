import { auth } from '@/auth';
import { NextResponse } from 'next/server';

export default auth((request) => {
  const isLoggedIn = Boolean(request.auth?.user?.id);
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith('/admin') && !isLoggedIn) {
    const loginUrl = new URL('/login', request.nextUrl);
    loginUrl.searchParams.set('callbackUrl', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === '/login' && isLoggedIn) {
    return NextResponse.redirect(new URL('/admin', request.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/admin/:path*', '/login']
};
