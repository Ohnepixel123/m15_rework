import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/proxy'
import { safeNext } from '@/lib/safe-redirect'

export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request)
  const pathname = request.nextUrl.pathname

  if (pathname.startsWith('/auth')) {
    if (user && (pathname === '/auth/login' || pathname === '/auth/sign-up')) {
      const destination = safeNext(request.nextUrl.searchParams.get('next'))
      return redirectWithCookies(new URL(destination, request.url), response)
    }
    return preventPrivateCaching(response)
  }

  if (!user) {
    const loginUrl = new URL('/auth/login', request.url)
    loginUrl.searchParams.set('next', `${pathname}${request.nextUrl.search}`)
    return redirectWithCookies(loginUrl, response)
  }

  return preventPrivateCaching(response)
}

function preventPrivateCaching(response: NextResponse) {
  response.headers.set('Cache-Control', 'private, no-store, max-age=0')
  return response
}

function redirectWithCookies(url: URL, response: NextResponse) {
  const redirect = NextResponse.redirect(url)
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return preventPrivateCaching(redirect)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
