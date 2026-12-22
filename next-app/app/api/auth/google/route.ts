import { NextRequest, NextResponse } from 'next/server';
import { GOOGLE_CALLBACK, GOOGLE_COOKIE, googleReady, safePath, siteOrigin, startTrip } from '@/lib/auth/google';

/** Sends the person to Google. */
export async function GET(req: NextRequest) {
    const origin = siteOrigin(req.nextUrl.origin);
    if (!googleReady) return NextResponse.redirect(new URL('/login?error=google_off', origin));
    const { trip, url } = startTrip(origin, safePath(req.nextUrl.searchParams.get('redirect')));
    const response = NextResponse.redirect(url);
    response.headers.set('Cache-Control', 'no-store');
    response.cookies.set(GOOGLE_COOKIE, JSON.stringify(trip), { httpOnly: true, secure: origin.startsWith('https'), sameSite: 'lax', maxAge: 600, path: GOOGLE_CALLBACK });
    return response;
}
