
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ChevronDown } from 'lucide-react';
import { z } from 'zod';

import { AuthPage, completeEmail, emailField, Field, FieldError, FormError, Other, PasswordField, Strength, Submit } from '@/components/auth/AuthPage';
import { GoogleButton, Or } from '@/components/auth/Google';
import { facultyOptions, levelOptions } from '@/app/register/constants';

const emailSchema = z.object({
    email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
});

const passwordSchema = z.object({
    password: z.string()
        .min(9, 'Password must be at least 9 characters')
        .regex(/[A-Z]/, 'Password needs at least one uppercase letter'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
});

type FormErrors = {
    email?: string;
    otp?: string;
    password?: string;
    confirmPassword?: string;
    name?: string;
    telephone?: string;
    faculty?: string;
    id?: string;
    nationalId?: string;
    studentLevel?: string;
    hasLaptop?: string;
    profiles?: string;
};

export default function Register() {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [isReturningUser, setIsReturningUser] = useState(false);
    const [returningUserName, setReturningUserName] = useState<string | null>(null);

    // Step 1: Account
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // Step 2: OTP
    const [otp, setOtp] = useState('');

    // Step 3: Trainee/Trainer Info
    const applicationType = 'trainee';
    const [formData, setFormData] = useState({
        name: '',
        telephone: '',
        faculty: '',
        id: '',
        nationalId: '',
        studentLevel: '',
        hasLaptop: '',
        codeforcesProfile: '',
        leetcodeProfile: '',
    });

    const [errors, setErrors] = useState<FormErrors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    const otpInputRef = useRef<HTMLInputElement>(null);
    const isSubmittingRef = useRef(false);
    const { register: authRegister, isAuthenticated } = useAuth();
    const router = useRouter();
    const [fromGoogle, setFromGoogle] = useState(false);
    useEffect(() => setFromGoogle(new URLSearchParams(window.location.search).get('from') === 'google'), []);

    useEffect(() => {
        if (isAuthenticated) router.replace('/dashboard');
    }, [isAuthenticated, router]);

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const t = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
        return () => clearTimeout(t);
    }, [resendCooldown]);

    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setEmail(completeEmail(e.target.value, email));
        if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        let newValue: string | boolean = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

        if (name === 'id' || name === 'nationalId') {
            newValue = value.replace(/\D/g, '');
        }

        if (name === 'telephone') {
            newValue = value.replace(/[^\d+]/g, '');
            if (newValue && !newValue.startsWith('+20')) {
                if (newValue.startsWith('20')) {
                    newValue = '+' + newValue;
                } else if (newValue.startsWith('0')) {
                    newValue = '+20' + newValue.substring(1);
                } else if (!newValue.startsWith('+')) {
                    newValue = '+20' + newValue;
                }
            }
            if (typeof newValue === 'string' && newValue.length > 13) {
                newValue = newValue.substring(0, 13);
            }
        }

        setFormData(prev => ({ ...prev, [name]: newValue }));
        if (errors[name as keyof FormErrors]) {
            setErrors(prev => ({ ...prev, [name]: undefined }));
        }
    };

    const sendOtp = async () => {
        const res = await fetch('/api/auth/send-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to send code');
        return data;
    };

    const handleStep1Submit = async () => {
        const emailResult = emailSchema.safeParse({ email });
        const passResult = passwordSchema.safeParse({ password, confirmPassword });

        const newErrors: FormErrors = {};
        if (!emailResult.success) newErrors.email = emailResult.error.issues[0].message;
        if (!passResult.success) {
            passResult.error.issues.forEach(i => {
                newErrors[i.path[0] as keyof FormErrors] = i.message;
            });
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        isSubmittingRef.current = true;
        setSubmitError(null);
        setErrors({});
        setLoading(true);

        try {
            const data = await sendOtp();
            if (data.alreadyVerified) {
                // Email was already verified before — check if returning user
                await checkAndRouteReturningUser();
            } else {
                setResendCooldown(60);
                setStep(2);
                setTimeout(() => otpInputRef.current?.focus(), 100);
            }
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Something went wrong');
        } finally {
            setLoading(false);
            isSubmittingRef.current = false;
        }
    };

    const handleStep2Submit = async () => {
        if (otp.length !== 6) {
            setErrors({ otp: 'Enter the 6-digit code' });
            return;
        }

        isSubmittingRef.current = true;
        setSubmitError(null);
        setErrors({});
        setLoading(true);

        try {
            const res = await fetch('/api/auth/verify-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, code: otp }),
            });
            const data = await res.json();

            if (!res.ok) {
                setSubmitError(data.error || 'Verification failed');
                return;
            }

            // OTP verified — check if returning user
            await checkAndRouteReturningUser();
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Verification failed');
        } finally {
            setLoading(false);
            isSubmittingRef.current = false;
        }
    };

    const handleResendOtp = async () => {
        if (resendCooldown > 0) return;
        setLoading(true);
        setSubmitError(null);
        try {
            await sendOtp();
            setResendCooldown(60);
            setOtp('');
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Failed to resend');
        } finally {
            setLoading(false);
        }
    };

    const checkAndRouteReturningUser = async () => {
        try {
            const checkRes = await fetch('/api/auth/check-application', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });
            const checkData = await checkRes.json();

            if (checkData.hasApplication) {
                // Returning user — skip form and create account directly
                setIsReturningUser(true);
                setReturningUserName(checkData.name);
                setLoading(true);
                try {
                    await authRegister({ email, password });
                    router.replace('/dashboard');
                } catch (err: any) {
                    setSubmitError(err.message || 'Registration failed');
                    setLoading(false);
                }
            } else {
                // New user — show the application form
                setStep(3);
            }
        } catch {
            // If check fails, fall back to showing the form
            setStep(3);
        }
    };

    const handleStep3Submit = async () => {
        const newErrors: FormErrors = {};
        if (!formData.name.trim()) newErrors.name = 'Name is required';
        if (!formData.telephone.trim() || !/^\+20\d{10}$/.test(formData.telephone)) newErrors.telephone = 'Valid phone number is required (+20...)';
        if (!formData.faculty) newErrors.faculty = 'Faculty is required';
        if (!formData.id.trim() || formData.id.length < 7) newErrors.id = 'Valid student ID is required';
        if (formData.nationalId && formData.nationalId.length !== 14) newErrors.nationalId = 'National ID must be 14 digits';
        if (!formData.studentLevel) newErrors.studentLevel = 'Level is required';

        if (formData.hasLaptop === '') {
            newErrors.hasLaptop = 'Please select if you have a laptop';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        isSubmittingRef.current = true;
        setSubmitError(null);
        setErrors({});
        setLoading(true);

        const fullSubmissionData = {
            email,
            password,
            applicationType,
            ...formData,
        };

        try {
            await authRegister(fullSubmissionData);
            router.replace('/dashboard');
        } catch (err: any) {
            setSubmitError(err.message || 'Registration failed');
        } finally {
            setLoading(false);
            isSubmittingRef.current = false;
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading || isSubmittingRef.current) return;
        if (step === 1) await handleStep1Submit();
        else if (step === 2) await handleStep2Submit();
        else if (step === 3) await handleStep3Submit();
    };

    const typed = (name: keyof FormErrors, set: (value: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
        set(e.target.value);
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: undefined }));
    };
    const pick = (name: 'faculty' | 'studentLevel', label: string, options: { label: string; value: string }[]) => (
        <div>
            <label htmlFor={name} className="ui-label !mb-1.5">{label}</label>
            <div className="relative">
                <select id={name} name={name} value={formData[name]} onChange={handleFormChange} aria-invalid={!!errors[name]} className="ui-field appearance-none truncate !pr-9">
                    <option value="" className="bg-black">Choose</option>
                    {options.map(opt => <option key={opt.value} value={opt.value} className="bg-black">{opt.label}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
            </div>
            <FieldError>{errors[name]}</FieldError>
        </div>
    );

    return (
        <AuthPage
            scene={{ name: 'steps', step }}
            title={['Create your account', 'Check your email', 'About you'][step - 1]}
            about={step === 1 ? 'Free, for everyone.' : <><span className="text-[var(--color-accent)]">Step {step} of 3.</span> {['', `We sent a code to ${email}.`, 'The last step.'][step - 1]}</>}
        >
            {step === 1 && (fromGoogle
                ? <p className="mb-5 rounded-[10px] border border-[var(--color-line)] px-4 py-3 text-sm text-[var(--color-text-secondary)]">That is a Horus email, so you get a Horus account. Make it here.</p>
                : <><GoogleButton /><Or>Horus student? Use your university email</Or></>)}
            <form onSubmit={handleSubmit} noValidate className={step === 3 ? 'space-y-3' : 'space-y-4'}>
                <FormError>{submitError}</FormError>

                {step === 1 && (
                    <>
                        <Field label="Horus email or ID" {...emailField} value={email} onChange={handleEmailChange} error={errors.email} />
                        <div>
                            <PasswordField label="Password" autoComplete="new-password" placeholder="9 characters, 1 uppercase" value={password} onChange={typed('password', setPassword)} error={errors.password} />
                            <Strength password={password} />
                        </div>
                        <PasswordField label="Write it again" autoComplete="new-password" placeholder="The same password" value={confirmPassword} onChange={typed('confirmPassword', setConfirmPassword)} error={errors.confirmPassword} />
                    </>
                )}

                {step === 2 && (
                    <div>
                        <Field
                            ref={otpInputRef} label="The 6 digits" type="text" inputMode="numeric" maxLength={6} autoComplete="one-time-code" placeholder="000000"
                            value={otp} onChange={typed('otp', (value) => setOtp(value.replace(/\D/g, '')))} error={errors.otp}
                            className="!h-16 text-center font-mono !text-[28px] tracking-[0.4em]"
                        />
                        <div className="mt-1 flex items-center justify-between text-[13px] text-[var(--color-text-secondary)]">
                            <span>Look in spam too</span>
                            <button type="button" onClick={handleResendOtp} disabled={resendCooldown > 0 || loading} className="py-2 tabular-nums enabled:text-white enabled:underline enabled:decoration-white/30 enabled:underline-offset-4">
                                {resendCooldown > 0 ? `Send again in ${resendCooldown}s` : 'Send again'}
                            </button>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <>
                        <Field label="Full name" name="name" type="text" autoComplete="name" value={formData.name} onChange={handleFormChange} error={errors.name} />
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field label="Phone" name="telephone" type="text" inputMode="tel" autoComplete="tel" placeholder="+201xxxxxxxxx" value={formData.telephone} onChange={handleFormChange} error={errors.telephone} />
                            <Field label="Student ID" name="id" type="text" inputMode="numeric" autoComplete="off" placeholder="82xxxxxx" maxLength={12} value={formData.id} onChange={handleFormChange} error={errors.id} />
                            {pick('faculty', 'Faculty', facultyOptions)}
                            {pick('studentLevel', 'Level', levelOptions)}
                            <Field label="National ID (optional)" name="nationalId" type="text" inputMode="numeric" autoComplete="off" placeholder="14 digits" maxLength={14} value={formData.nationalId} onChange={handleFormChange} error={errors.nationalId} />
                            <fieldset>
                                <legend className="ui-label !mb-1.5">Do you have a laptop?</legend>
                                <div className="ui-tabs">
                                    {[['true', 'Yes'], ['false', 'No']].map(([value, label]) => (
                                        <label key={value} className="ui-tab flex-1 cursor-pointer has-[:checked]:bg-white/[0.12] has-[:checked]:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--color-accent)]">
                                            <input type="radio" name="hasLaptop" value={value} checked={formData.hasLaptop === value} onChange={handleFormChange} className="sr-only" />{label}
                                        </label>
                                    ))}
                                </div>
                                <FieldError>{errors.hasLaptop}</FieldError>
                            </fieldset>
                        </div>
                    </>
                )}

                <Submit busy={loading} disabled={step === 2 && otp.length !== 6}>{['Send me a code', 'Continue', 'Create account'][step - 1]}</Submit>
            </form>
            <div className="mt-3"><Other ask="Already have an account?" href="/login">Sign in</Other></div>
        </AuthPage>
    );
}
