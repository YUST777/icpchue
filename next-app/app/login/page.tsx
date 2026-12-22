'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { z } from 'zod';
import { GoogleButton, Or } from '@/components/auth/Google';
import TutorialModal from '@/components/onboarding/TutorialModal';
import { AuthPage, completeEmail, emailField, Field, FormError, Other, PasswordField, Submit } from '@/components/auth/AuthPage';

// Zod validation schema
const loginSchema = z.object({
    email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
    password: z.string().min(1, 'Password is required').min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

const WHY: Record<string, string> = {
    google_off: 'Google sign-in is not open yet. Come back soon.',
    google_failed: 'Google sign-in did not work. Try again.',
    google_busy: 'Too many sign-ins from your network. Try again in an hour.',
    use_password: 'This email already has an account. Sign in with its password.',
};

/** Where to go after login: a ?redirect= path inside this site, else the dashboard. */
function postLoginPath(): string {
    if (typeof window === 'undefined') return '/dashboard';
    const target = new URLSearchParams(window.location.search).get('redirect') || '';
    // Same-site paths only ("/x", never "//host" or "/\\host"), so the link cannot send users elsewhere.
    return /^\/(?![/\\])/.test(target) ? target : '/dashboard';
}

export default function Login() {
    const [showTutorial, setShowTutorial] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<Partial<LoginFormData>>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const isSubmittingRef = useRef(false);
    const { login, isAuthenticated } = useAuth();
    const router = useRouter();

    // Redirect if already logged in
    useEffect(() => {
        if (isAuthenticated) {
            router.replace(postLoginPath());
        }
    }, [isAuthenticated, router]);

    // Why the sign-in with Google came back here
    const [to, setTo] = useState<string>();
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        setTo(params.get('redirect') ?? undefined);
        const why = WHY[params.get('error') ?? ''];
        if (why) setSubmitError(why);
    }, []);

    const handleTutorialClose = () => {
        setShowTutorial(false);
    };

    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = completeEmail(e.target.value, email);
        setEmail(value);
        if (errors.email) validateField('email', value);
    };

    const validateField = (field: keyof LoginFormData, value: string) => {
        try {
            loginSchema.shape[field].parse(value);
            setErrors(prev => ({ ...prev, [field]: undefined }));
        } catch (err) {
            if (err instanceof z.ZodError) {
                setErrors(prev => ({ ...prev, [field]: err.issues[0].message }));
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading || isSubmittingRef.current) return;

        const result = loginSchema.safeParse({ email, password });
        if (!result.success) {
            const fieldErrors: Partial<LoginFormData> = {};
            result.error.issues.forEach((issue) => {
                const field = issue.path[0] as keyof LoginFormData;
                fieldErrors[field] = issue.message;
            });
            setErrors(fieldErrors);
            return;
        }

        isSubmittingRef.current = true;
        setSubmitError(null);
        setErrors({});
        setLoading(true);

        try {
            await login(email, password);
            router.replace(postLoginPath());
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Login failed');
            isSubmittingRef.current = false;
            setLoading(false);
        }
    };

    return (
        <AuthPage scene={{ name: 'door', busy: loading }} title="Sign in" about="Your sheets, sessions and rank are inside.">
            <TutorialModal isOpen={showTutorial} onClose={handleTutorialClose} />

            {submitError && <div className="mb-4"><FormError>{submitError}</FormError></div>}
            <GoogleButton to={to} />
            <Or>Horus student? Use your account</Or>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <Field label="Horus email or ID" {...emailField} value={email} onChange={handleEmailChange} onBlur={() => validateField('email', email)} error={errors.email} />
                <PasswordField
                    label="Password" autoComplete="current-password" placeholder="Your password" value={password}
                    onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) validateField('password', e.target.value);
                    }}
                    onBlur={() => validateField('password', password)}
                    error={errors.password}
                    aside={<Link href="/forgot-password" className="-my-2 py-2 text-[13px] text-[var(--color-text-secondary)] underline decoration-white/30 underline-offset-4 hover:text-white">Forgot password?</Link>}
                />
                <Submit busy={loading}>Sign in</Submit>
            </form>

            <div className="mt-4">
                <Other ask="Horus student without an account?" href="/register">Create one</Other>
                <p className="mt-1 text-center text-[13px] text-[var(--color-text-secondary)]">
                    <button type="button" onClick={() => setShowTutorial(true)} className="py-2 underline decoration-white/30 underline-offset-4 hover:text-white">How to sign in</button>
                    <span aria-hidden className="mx-3">·</span>
                    <Link href="/terms" className="inline-block py-2 underline decoration-white/30 underline-offset-4 hover:text-white">Terms of Service</Link>
                </p>
            </div>
        </AuthPage>
    );
}
