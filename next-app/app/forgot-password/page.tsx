'use client';

import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { AuthPage, completeEmail, emailField, Field, FormError, Go, JunkHelp, Other, Submit } from '@/components/auth/AuthPage';

const emailSchema = z.object({
    email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
});

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');
    const [errors, setErrors] = useState<{ email?: string }>({});

    const [wait, setWait] = useState(0);
    const [sent, setSent] = useState(false);

    useEffect(() => {
        if (wait <= 0) return;
        const t = setTimeout(() => setWait(wait - 1), 1000);
        return () => clearTimeout(t);
    }, [wait]);

    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setEmail(completeEmail(e.target.value, email));
        if (errors.email) setErrors({});
    };

    const send = async () => {
        if (status === 'loading') return;

        const result = emailSchema.safeParse({ email });
        if (!result.success) {
            setErrors({ email: result.error.issues[0].message });
            return;
        }

        setStatus('loading');
        setMessage('');
        setErrors({});

        try {
            const response = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.toLowerCase() }),
            });
            const data = await response.json();
            if (response.ok && data.success) {
                setStatus('success');
                setSent(true);
                setWait(60);
            } else {
                setStatus('error');
                setMessage(data.error || 'Failed to send reset link');
            }
        } catch {
            setStatus('error');
            setMessage('Network error. Please try again later.');
        }
    };

    return (
        <AuthPage scene={{ name: 'locked', sent }} title={sent ? 'Check your email' : 'Forgot your password?'} about={sent ? `If ${email} has an account, the link is on its way.` : 'We will email you a link to make a new one.'}>
            {sent ? (
                <div className="space-y-4">
                    <FormError>{status === 'error' ? message : null}</FormError>
                    <JunkHelp what="link" wait={wait} busy={status === 'loading'} onResend={send} />
                    <Go href="/login">Back to sign in</Go>
                </div>
            ) : (
                <form onSubmit={(e) => { e.preventDefault(); send(); }} noValidate className="space-y-4">
                    <FormError>{status === 'error' ? message : null}</FormError>
                    <Field label="Email or ID" {...emailField} value={email} onChange={handleEmailChange} error={errors.email} />
                    <Submit busy={status === 'loading'}>Send the link</Submit>
                </form>
            )}
            <div className="mt-4">
                {!sent && <Other ask="Remember it?" href="/login">Sign in</Other>}
                <Other ask="No account yet?" href="/register">Create one</Other>
            </div>
        </AuthPage>
    );
}
