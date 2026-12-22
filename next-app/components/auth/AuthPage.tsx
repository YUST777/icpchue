'use client';

import { useId, useState, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ExternalLink, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthArt, type AuthScene } from './AuthArt';

/** The frame of sign in, register and the password pages: the drawing on the left (on top on phones), the form on the right. */
export function AuthPage({ scene, title, about, children }: { scene: AuthScene; title: string; about?: ReactNode; children: ReactNode }) {
    return (
        <main dir="ltr" className="flex min-h-[100dvh] w-full flex-col bg-[var(--color-page)] text-white lg:flex-row">
            <div className="relative h-[200px] shrink-0 border-b border-[var(--color-line)] lg:sticky lg:top-0 lg:h-[100dvh] lg:min-w-0 lg:flex-1 lg:border-b-0 lg:border-r">
                <AuthArt scene={scene} />
                <Link href="/" aria-label="ICPC HUE home" className="absolute left-4 top-3 flex min-h-11 items-center gap-3 rounded-lg px-2 text-base font-medium hover:opacity-80 lg:left-6 lg:top-6">
                    <Image src="/icons/icpchue.svg" alt="" width={32} height={32} priority /><span className="max-lg:hidden">ICPC HUE</span>
                </Link>
            </div>
            <div className="flex flex-1 flex-col px-5 py-7 sm:px-10 lg:w-[41%] lg:flex-none lg:justify-center lg:px-10 lg:py-6">
                <div className="mx-auto w-full max-w-[420px]">
                    <h1 className="text-[32px] font-medium leading-[1.1] tracking-tight lg:text-[36px]">{title}</h1>
                    {about && <p className="mt-2 break-words text-base text-[var(--color-text-secondary)]">{about}</p>}
                    <div className="mt-6">{children}</div>
                </div>
            </div>
        </main>
    );
}

export const FieldError = ({ id, children }: { id?: string; children?: string }) => (children ? <p id={id} role="alert" className="mt-1.5 text-[13px] leading-5 text-[var(--color-bad)]">{children}</p> : null);

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; aside?: ReactNode; ref?: Ref<HTMLInputElement> };

export function Field({ label, error, aside, className = '', children, ...input }: FieldProps) {
    const id = useId();
    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
                <label htmlFor={id} className="ui-label !mb-0">{label}</label>
                {aside}
            </div>
            <div className="relative">
                <input id={id} dir="ltr" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} className={`ui-field ${className}`} {...input} />
                {children}
            </div>
            <FieldError id={`${id}-error`}>{error}</FieldError>
        </div>
    );
}

export function PasswordField(props: FieldProps) {
    const [shown, setShown] = useState(false);
    return (
        <Field {...props} type={shown ? 'text' : 'password'} className="!pr-12">
            <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'} className="absolute right-0.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center text-[var(--color-text-secondary)] transition-colors hover:text-white">
                {shown ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
        </Field>
    );
}

export const emailField = { type: 'text', inputMode: 'email', autoComplete: 'username', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, placeholder: 'Your email or Horus ID' } as const;

/** Typing a student ID completes the university email. Deleting never does. */
export const completeEmail = (value: string, before: string) => (value.length >= before.length && /^\d{7,8}$/.test(value) ? `${value}@horus.edu.eg` : value);

export function strengthOf(password: string) {
    if (!password) return { share: 0, label: '' };
    const score = [password.length >= 9, password.length >= 12, /[A-Z]/.test(password), /[a-z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length;
    if (score < 3) return { share: 0.3, label: 'Weak' };
    if (score < 4) return { share: 0.6, label: 'Good' };
    if (score < 5) return { share: 0.8, label: 'Strong' };
    return { share: 1, label: 'Very strong' };
}

export function Strength({ password }: { password: string }) {
    const { share, label } = strengthOf(password);
    if (!password) return null;
    return (
        <div className="mt-2 flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full origin-left rounded-full bg-[var(--color-accent)] transition-transform" style={{ transform: `scaleX(${share})` }} /></span>
            <span aria-live="polite">{label}</span>
        </div>
    );
}

export const FormError = ({ children }: { children?: string | null }) => (children ? <p role="alert" className="rounded-[10px] border border-[var(--color-bad)]/30 bg-[var(--color-bad)]/10 px-4 py-3 text-sm text-[var(--color-bad)]">{children}</p> : null);

export function Submit({ busy, disabled, children }: { busy: boolean; disabled?: boolean; children: ReactNode }) {
    return (
        <button type="submit" disabled={busy || disabled} aria-busy={busy} className="ui-button-primary w-full !min-h-[48px] !text-base disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? <><Loader2 className="animate-spin" size={18} aria-hidden /><span className="sr-only">Please wait</span></> : <>{children}<ArrowRight size={18} aria-hidden /></>}
        </button>
    );
}

export const Go = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="ui-button-primary w-full !min-h-[48px] !text-base">{children}<ArrowRight size={18} aria-hidden /></Link>;

/** Mail is delivered within a minute but often lands in Junk at Horus, so people wait for something that has already arrived. */
export function JunkHelp({ what, wait, busy, onResend }: { what: 'code' | 'link'; wait: number; busy: boolean; onResend: () => void }) {
    return (
        <div>
            <div className="rounded-[10px] border border-[var(--color-accent)]/30 px-4 py-3">
                <p className="text-base font-medium">Look in your Junk folder</p>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">The {what} often lands there. It takes about a minute. In the Outlook app, open the menu, then Junk.</p>
                <a href="https://outlook.office.com/mail/junkemail" target="_blank" rel="noopener noreferrer" className="ui-button-secondary mt-3 w-full !min-h-[44px]">Open my Junk folder<ExternalLink size={16} aria-hidden /></a>
            </div>
            <div className="mt-1 flex items-center justify-between gap-3 text-[13px] text-[var(--color-text-secondary)]">
                <span>Only the newest {what} works</span>
                <button type="button" onClick={onResend} disabled={wait > 0 || busy} className="shrink-0 py-2 tabular-nums enabled:text-white enabled:underline enabled:decoration-white/30 enabled:underline-offset-4">
                    {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
                </button>
            </div>
        </div>
    );
}

/** "Already have an account? Sign in" */
export const Other = ({ ask, href, children }: { ask: string; href: string; children: ReactNode }) => (
    <p className="text-center text-sm text-[var(--color-text-secondary)]">{ask} <Link href={href} className="inline-block py-2 font-medium text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">{children}</Link></p>
);
