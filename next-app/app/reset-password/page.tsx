'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { AuthPage, FormError, Go, Other, PasswordField, Strength, strengthOf, Submit } from '@/components/auth/AuthPage';

export default function ResetPassword() {
    return (
        <Suspense fallback={<div className="min-h-[100dvh] w-full bg-[var(--color-page)]" />}>
            <ResetPasswordInner />
        </Suspense>
    );
}

function ResetPasswordInner() {
    const router = useRouter();
    // Supabase puts a short-lived recovery session in the URL fragment of the
    // emailed link. Fragments never reach the server, so read it here, then
    // strip it from the address bar.
    const [accessToken, setAccessToken] = useState<string | null>(null);
    const [tokenHash, setTokenHash] = useState<string | null>(null);
    const [linkState, setLinkState] = useState<'checking' | 'ready' | 'invalid'>('checking');
    const [linkError, setLinkError] = useState('This reset link is invalid, expired, or was already used. Please request a new one.');

    useEffect(() => {
        const query = new URLSearchParams(window.location.search);
        const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const token = params.get('access_token');
        const hash = query.get('token_hash');
        if (hash && (query.get('type') || 'recovery') === 'recovery') {
            // Do not spend the token on page load (email scanners load pages too).
            setTokenHash(hash);
            setLinkState('ready');
        } else if (token && params.get('type') === 'recovery') {
            setAccessToken(token);
            setLinkState('ready');
        } else {
            if (params.get('error_code') === 'otp_expired' || params.get('error')) {
                setLinkError('This reset link has expired or was already used. Please request a new one.');
            }
            setLinkState('invalid');
        }
        if (window.location.hash || window.location.search) {
            window.history.replaceState(null, '', window.location.pathname);
        }
    }, []);

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    if (linkState === 'checking') {
        return <div className="min-h-[100dvh] w-full bg-[var(--color-page)]" />;
    }

    if (linkState === 'invalid' || (!accessToken && !tokenHash)) {
        return (
            <AuthPage scene={{ name: 'locked', sent: false }} title="This link does not work" about={linkError}>
                <Go href="/forgot-password">Get a new link</Go>
            </AuthPage>
        );
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setStatus('error');
            setMessage("Passwords don't match");
            return;
        }
        if (password.length < 9) {
            setStatus('error');
            setMessage('Password must be at least 9 characters');
            return;
        }
        if (!/[A-Z]/.test(password)) {
            setStatus('error');
            setMessage('Password needs at least one uppercase letter');
            return;
        }

        setStatus('loading');
        setMessage('');

        try {
            const res = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(tokenHash ? { tokenHash, newPassword: password } : { accessToken, newPassword: password }),
            });
            const data = await res.json().catch(() => ({}));

            if (res.ok && data.success) {
                setStatus('success');
                setTimeout(() => router.push('/login'), 3000);
            } else {
                setStatus('error');
                setMessage(data.error || 'Failed to reset password');
            }
        } catch {
            setStatus('error');
            setMessage('Network error. Please try again.');
        }
    };

    const done = status === 'success';
    return (
        <AuthPage scene={{ name: 'lock', strength: strengthOf(password).share, done }} title={done ? 'Password changed' : 'Make a new password'} about={done ? 'Taking you to sign in...' : 'At least 9 characters, with one uppercase letter.'}>
            {done ? <Go href="/login">Sign in now</Go> : (
                <>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <FormError>{status === 'error' ? message : null}</FormError>
                        <div>
                            <PasswordField label="New password" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); if (status === 'error') setStatus('idle'); }} required minLength={9} />
                            <Strength password={password} />
                        </div>
                        <PasswordField label="Write it again" autoComplete="new-password" value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); if (status === 'error') setStatus('idle'); }} required />
                        <Submit busy={status === 'loading'}>Save password</Submit>
                    </form>
                    <div className="mt-4"><Other ask="Remember the old one?" href="/login">Sign in</Other></div>
                </>
            )}
        </AuthPage>
    );
}
