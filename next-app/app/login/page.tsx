'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useToasts } from '@/components/ui/toast';


import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { z } from 'zod';
import TutorialModal from '@/components/onboarding/TutorialModal';
import { AuthPage, completeEmail, emailField, Field, FormError, Other, PasswordField, Submit } from '@/components/auth/AuthPage';

// Zod validation schema
const loginSchema = z.object({
    email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
    password: z.string().min(1, 'Password is required').min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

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
    const toasts = useToasts();
    const router = useRouter();

    // Redirect if already logged in
    useEffect(() => {
        if (isAuthenticated) {
            router.replace(postLoginPath());
        }
    }, [isAuthenticated, router]);

    // Handle search params for errors
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const error = params.get('error');
            const handle = params.get('handle');

            if (error === 'cf_not_linked') {
                toasts.message({
                    text: (
                        <span className="text-sm font-medium">
                            You must <Link href="/apply" className="font-medium underline underline-offset-4">apply</Link> then <Link href="/register" className="font-medium underline underline-offset-4">sign up</Link>
                        </span>
                    ),
                    preserve: true
                });
                // Clean URL
                const newUrl = window.location.pathname;
                window.history.replaceState({}, '', newUrl);
            } else if (error === 'oauth_failed') {
                setSubmitError('Codeforces login failed. Please try again.');
            }
        }
    }, []);

    // Check for tutorial on mount
    useEffect(() => {
        const hasSeen = localStorage.getItem('icpchue_login_tutorial_seen');
        if (!hasSeen) {
            const timer = setTimeout(() => setShowTutorial(true), 1000);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleTutorialClose = () => {
        localStorage.setItem('icpchue_login_tutorial_seen', 'true');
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

    const handleCodeforcesLogin = () => {
        setLoading(true);
        window.location.href = '/api/auth/codeforces/login';
    };

    return (
        <AuthPage scene={{ name: 'door', busy: loading }} title="Sign in" about="Your sheets, sessions and rank are inside.">
            <TutorialModal isOpen={showTutorial} onClose={handleTutorialClose} />

            <button type="button" onClick={handleCodeforcesLogin} disabled={loading} className="ui-button-secondary w-full !min-h-[48px] !text-base disabled:opacity-50">
                <Image src="/icons/Codeforces.colored.svg" alt="" width={20} height={20} />
                Continue with Codeforces
            </button>

            <div className="my-5 flex items-center gap-4 text-[13px] text-[var(--color-text-secondary)] before:h-px before:flex-1 before:bg-[var(--color-line)] after:h-px after:flex-1 after:bg-[var(--color-line)]">or with email</div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <FormError>{submitError}</FormError>
                <Field label="Email or ID" {...emailField} value={email} onChange={handleEmailChange} onBlur={() => validateField('email', email)} error={errors.email} />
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
                <Other ask="No account yet?" href="/register">Create one</Other>
                <p className="mt-1 text-center text-[13px] text-[var(--color-text-secondary)]">
                    <button type="button" onClick={() => setShowTutorial(true)} className="py-2 underline decoration-white/30 underline-offset-4 hover:text-white">How to sign in</button>
                    <span aria-hidden className="mx-3">·</span>
                    <Link href="/terms" className="inline-block py-2 underline decoration-white/30 underline-offset-4 hover:text-white">Terms of Service</Link>
                </p>
            </div>
        </AuthPage>
    );
}
