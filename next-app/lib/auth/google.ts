import 'server-only';

import crypto from 'crypto';

/** Asking Google who somebody is: the authorization code flow with state, nonce and PKCE. */
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
export const googleReady = Boolean(CLIENT_ID && CLIENT_SECRET);

export const GOOGLE_COOKIE = 'google_oauth';
export const GOOGLE_CALLBACK = '/api/auth/callback/google';
/** What the browser keeps while the person is at Google. */
export interface Trip { state: string; nonce: string; verifier: string; to: string }

/** The site answers on two hosts, and the cookies of one are not seen by the other, so people come back to the one they left from. */
export function siteOrigin(origin: string): string {
    if (origin === 'https://icpchue.com' || origin === 'https://www.icpchue.com') return origin;
    if (process.env.NODE_ENV === 'development' && /^http:\/\/localhost(:\d+)?$/.test(origin)) return origin;
    return process.env.NEXT_PUBLIC_SITE_URL || 'https://icpchue.com';
}

const WWW = 'https://www.icpchue.com';
/** Codeforces only comes back to one host. The state remembers who left from the other one, and the callback sends them on. */
export const markHost = (origin: string, state: string) => (origin === WWW ? `www-${state}` : state);
export const hostToReturn = (origin: string, state: string | null) => (state?.startsWith('www-') && origin !== WWW ? WWW : null);

/** Same-site paths only ("/x", never "//host" or "/\\host"), so a link cannot send people elsewhere. */
export const safePath = (path: unknown) => (typeof path === 'string' && path.length < 300 && /^\/(?![/\\])/.test(path) ? path : '/dashboard');

const random = () => crypto.randomBytes(32).toString('base64url');

export function startTrip(origin: string, to: string) {
    const trip: Trip = { state: random(), nonce: random(), verifier: random(), to };
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
        client_id: CLIENT_ID!, redirect_uri: origin + GOOGLE_CALLBACK, response_type: 'code', scope: 'openid email profile',
        state: trip.state, nonce: trip.nonce, prompt: 'select_account',
        code_challenge: crypto.createHash('sha256').update(trip.verifier).digest('base64url'), code_challenge_method: 'S256',
    }).toString();
    return { trip, url };
}

export interface GooglePerson {
    sub: string;
    email: string;
    name: string;
    /** Google runs this mailbox, so whoever signs in owns it now. For other addresses Google only checked it once. */
    owns: boolean;
}

/** Reads the token's claims. It came straight from Google over TLS, so its signature needs no second check. */
export function readClaims(token: string, clientId: string, nonce: string, now = Date.now()): GooglePerson {
    const c = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    if (!['https://accounts.google.com', 'accounts.google.com'].includes(c.iss)) throw new Error('wrong issuer');
    if (c.aud !== clientId) throw new Error('wrong audience');
    if (!(c.exp * 1000 > now)) throw new Error('expired');
    if (c.nonce !== nonce) throw new Error('wrong nonce');
    if (typeof c.sub !== 'string' || !c.sub || typeof c.email !== 'string' || c.email_verified !== true) throw new Error('no verified email');
    const email = c.email.trim().toLowerCase();
    return { sub: c.sub, email, name: String(c.name ?? ''), owns: email.endsWith('@gmail.com') || Boolean(c.hd) };
}

export async function askGoogle(code: string, trip: Trip, origin: string): Promise<GooglePerson> {
    const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({ grant_type: 'authorization_code', code, client_id: CLIENT_ID!, client_secret: CLIENT_SECRET!, redirect_uri: origin + GOOGLE_CALLBACK, code_verifier: trip.verifier }),
        signal: AbortSignal.timeout(10_000),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.id_token) throw new Error(`token ${res.status} ${body?.error ?? ''}`);
    return readClaims(body.id_token, CLIENT_ID!, trip.nonce);
}
