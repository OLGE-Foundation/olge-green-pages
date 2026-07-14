import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
  const session = req.cookies.get('admin_session')?.value;

  const isLoggedIn = session === process.env.ADMIN_PASSWORD;
  const isLoginPage = req.nextUrl.pathname === '/admin/login';

  if (!isLoggedIn && !isLoginPage) {
    return NextResponse.redirect(new URL('/admin/login', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};