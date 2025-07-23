import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const isLoginPage = request.nextUrl.pathname === '/login'
  const isAuthPage = request.nextUrl.pathname.startsWith('/auth/')
  const isApiRoute = request.nextUrl.pathname.startsWith('/api/')
  const isStaticAsset = request.nextUrl.pathname.startsWith('/_next/')
  
  const sessionToken = request.cookies.get('demo-session')
  const hasValidSession = sessionToken?.value === process.env.DEMO_SESSION_TOKEN
  
  // ログインページ、認証関連ページ、APIルート、静的アセットは認証をスキップ
  if (isLoginPage || isAuthPage || isApiRoute || isStaticAsset) {
    return NextResponse.next()
  }
  
  // 認証されていない場合はログインページへリダイレクト
  if (!hasValidSession) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}