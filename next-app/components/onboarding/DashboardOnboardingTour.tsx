'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';
import { renderToString } from 'react-dom/server';
import { ArrowRight, BookOpen, ListOrdered, Play, Shirt, Sparkles, Trophy, type LucideIcon } from 'lucide-react';
import { fetchWithCache } from '@/lib/cache/api-cache';
import { markSeen, seen, START_TOUR, TOUR_KEY, welcomeWaits } from '@/lib/welcome';

const renderIcon = (Icon: LucideIcon) => renderToString(
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--color-line)] bg-white/[0.08] text-[var(--color-accent)]">
        <Icon size={20} strokeWidth={2} className="block" />
    </span>
);
/** Latin words keep their own direction inside the Arabic text. */
const en = (text: string) => `<bdi dir="ltr">${text}</bdi>`;

/** The guided tour of the dashboard. It starts by itself on the profile the first time, or when the welcome asks for it. */
export default function DashboardOnboardingTour({ delay = 1500 }: { delay?: number }) {
    const router = useRouter();
    const running = useRef<ReturnType<typeof driver>>(undefined);
    const here = useRef(false);
    const startTour = useCallback(async () => {
        const phone = window.innerWidth < 768;
        const recap = await fetchWithCache<{ recap: unknown }>('/api/recap?v=3', { credentials: 'include' }, 300).then((data) => !!data.recap).catch(() => false);
        if (!here.current || running.current?.isActive()) return;
        const side = phone ? 'top' as const : 'right' as const;
        const step = (element: string | undefined, title: string, icon: LucideIcon, text: string, place: 'top' | 'right' | 'left' = side): DriveStep => ({
            element,
            popover: { title: `${renderIcon(icon)}<span>${title}</span>`, description: `<p dir="rtl">${text}</p>`, side: place, align: 'center' },
        });
        const nav = (name: string) => (phone ? `#mobile-nav-${name}` : `#onboarding-nav-${name}`);
        const steps = [
            step('[data-tour="room"]', 'دي أوضتك', Shirt, `ده الشكل الجديد لصفحتك. دوس على ${en('Customize')} وغيّر اللون والشعر والأوضة زي ما تحب.`, phone ? 'top' : 'right'),
            step('[data-tour="go"]', 'الزرار الأبيض', ArrowRight, 'في كل صفحة هتلاقيه في نفس المكان، وبيوديك على الخطوة الجاية على طول.', 'top'),
            step('[data-tour="mine"]', 'كل حاجتك هنا', Trophy, `الشيت اللي واقف عنده، الـ ${en('Streak')}، الـ ${en('Badges')}، وآخر سيشن نزلت.`, phone ? 'top' : 'left'),
            step(nav('sessions'), 'السيشنز المسجلة', Play, 'كل الشرح متسجل هنا، من أول سيشن لآخر واحدة، ومعاه السلايدز والملاحظات.'),
            step(nav('sheets'), 'الشيتات والتدريب', BookOpen, `هنا الشغل بجد. ٣ ليفلات: ${en('Level 0')} للأساسيات، ${en('Level 1')} للـ ${en('Problem Solving')}، و ${en('Level 2')} للمسائل المتقدمة.`),
            step(nav('leaderboard'), 'الترتيب والمنافسة', ListOrdered, 'شوف ترتيبك وسط طلاب حورس، ومين اللي قدامك، ومحتاج كام مسألة عشان تعدّيه.'),
            ...(recap ? [step(undefined, `الـ ${en('2026')} بتاعتك جاهزة`, Sparkles, `كام مسألة حليت؟ وكام ساعة قضيت؟ وكام مرة اترفض الحل؟<br/><a href="/recap" class="ui-button-primary mt-4 w-full">شوف سنتك في ${en('2026')}</a>`)] : []),
        ];

        const driverInstance = driver({
            showProgress: true,
            // Its own movement ignores clicks while it runs, for seconds on a slow computer
            animate: false,
            overlayColor: 'rgba(0, 0, 0, 0.75)',
            stagePadding: 10,
            stageRadius: 10,
            allowClose: true,
            doneBtnText: 'يلا نبدأ!',
            nextBtnText: 'التالي &larr;',
            prevBtnText: '&rarr; السابق',
            progressText: '{{current}} من {{total}}',
            popoverClass: 'icpchue-dashboard-tour-popover',
            steps,
            onDestroyed: () => markSeen(TOUR_KEY),
            // Opening the recap without a full page load lets its music start by itself
            onPopoverRender: ({ description }) => description.querySelector('a')?.addEventListener('click', (e) => {
                if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                e.preventDefault();
                router.push('/recap');
            }),
        });

        running.current = driverInstance;
        driverInstance.drive();
    }, [router]);

    useEffect(() => {
        here.current = true;
        window.addEventListener(START_TOUR, startTour);
        // While the welcome is on screen, the tour waits for its button
        const timer = seen(TOUR_KEY) || welcomeWaits() ? undefined : setTimeout(startTour, delay);
        return () => { window.removeEventListener(START_TOUR, startTour); clearTimeout(timer); here.current = false; running.current?.destroy(); };
    }, [delay, startTour]);

    return (
        <style jsx global>{`
            .icpchue-dashboard-tour-popover {
                direction: rtl !important;
                text-align: right !important;
                font-family: 'Segoe UI', Tahoma, 'Cairo', 'Noto Sans Arabic', sans-serif !important;
            }
            .icpchue-dashboard-tour-popover .driver-popover-title {
                direction: rtl !important;
                text-align: right !important;
                display: flex !important;
                align-items: center !important;
                gap: 10px !important;
                padding-left: 36px !important;
                line-height: 1.4 !important;
            }
            /* The words start on the right, so the X goes to the left corner */
            .icpchue-dashboard-tour-popover .driver-popover-close-btn {
                top: 17px !important;
                right: auto !important;
                left: 10px !important;
                display: flex !important;
                width: 32px !important;
                height: 32px !important;
                align-items: center !important;
                justify-content: center !important;
                border-radius: 8px !important;
                font-size: 22px !important;
                line-height: 1 !important;
            }
            .icpchue-dashboard-tour-popover .driver-popover-close-btn:hover {
                background: rgb(255 255 255 / 0.08) !important;
                color: var(--color-text) !important;
            }
            .icpchue-dashboard-tour-popover .driver-popover-description {
                direction: rtl !important;
                text-align: right !important;
                line-height: 1.8 !important;
                font-size: 14px !important;
            }
            .icpchue-dashboard-tour-popover .driver-popover-description ul {
                direction: rtl !important;
                text-align: right !important;
            }
            .icpchue-dashboard-tour-popover .driver-popover-footer {
                direction: rtl !important;
            }
            .icpchue-dashboard-tour-popover .driver-popover-navigation-btns {
                direction: rtl !important;
                gap: 8px !important;
            }
        `}</style>
    );
}

