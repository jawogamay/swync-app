import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  // Protected routes that require authentication
  const protectedRoutes = ['/swipe', '/matches', '/chat', '/onboarding', '/profile']
  
  // Auth routes that should redirect if already authenticated
  const authRoutes = ['/auth/login', '/auth/signup']
  
  const isProtectedRoute = protectedRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  )
  
  const isAuthRoute = authRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  )

  // Update the session and get the response
  const response = await updateSession(request)
  
  // Get user from the updated session
  const supabase = response.cookies.getAll()
  const hasSession = supabase.some(cookie => 
    cookie.name.includes('supabase') && cookie.value
  )

  // Redirect unauthenticated users from protected routes to login
  if (isProtectedRoute && !hasSession) {
    return Response.redirect(new URL('/auth/login', request.url))
  }

  // Redirect authenticated users from auth routes to swipe page
  if (isAuthRoute && hasSession) {
    return Response.redirect(new URL('/swipe', request.url))
  }

  return response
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
}

