import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
    title: { absolute: 'Help | ICPC HUE' },
    description: 'How to use the Verdict Helper extension and your ICPC HUE account, and how to reach us.',
    alternates: { canonical: 'https://icpchue.com/help' },
};

const STORE = 'https://chromewebstore.google.com/detail/verdict-helper/jeiffogppnpnefphgpglagmgbcnifnhj';
const link = 'text-[#E8C15A] underline underline-offset-4';

const QUESTIONS: { title: string; items: { q: string; a: string }[] }[] = [
    {
        title: 'Verdict Helper extension',
        items: [
            { q: 'What does it do?', a: 'When you submit a problem on ICPC HUE, it opens Codeforces, pastes your code and picks the language. You check it and press Submit there. The result then shows on ICPC HUE and your progress is saved.' },
            { q: 'It says I am not logged in', a: 'Log in to codeforces.com in the same browser, then try again. The extension uses the account you are logged in to and never sees your password.' },
            { q: 'It says Codeforces wants to verify that I am human', a: 'Open codeforces.com in a tab, finish the check, then go back and try again.' },
            { q: 'My solution is accepted on Codeforces but not on ICPC HUE', a: 'Open the problem on ICPC HUE and press Check again in the Codeforces tab. If nothing changes, refresh the page and make sure the extension is turned on.' },
            { q: 'It says my account is linked to a different Codeforces account', a: 'Log in to Codeforces with the account that is linked to ICPC HUE. If the linked one is wrong, write to us.' },
            { q: 'Does it work on a phone?', a: 'No. Chrome on phones has no extensions. Your code is copied, so you can paste it into Codeforces yourself.' },
        ],
    },
    {
        title: 'Your account',
        items: [
            { q: 'I forgot my password', a: 'Use "Forgot password" on the sign in page. We email you a link to make a new one.' },
            { q: 'How do I connect Codeforces?', a: 'Sign in, open Settings and use the Codeforces card.' },
            { q: 'How do I delete my data?', a: 'Write to us from the email of your account and we delete it.' },
        ],
    },
];

export default function Help() {
    return (
        <main className="min-h-screen bg-[var(--color-page)] px-5 pb-16 pt-20 font-sans text-white sm:px-8">
            <div className="mx-auto max-w-3xl">
                <Link href="/" className="text-sm text-[var(--color-text-secondary)] hover:text-white">&larr; ICPC HUE</Link>
                <h1 className="mb-3 mt-8 text-4xl font-medium text-[#E8C15A]">Help</h1>
                <p className="text-lg text-[var(--color-text-secondary)]">
                    Not answered here? Write to <a href="mailto:contact@icpchue.com" className={link}>contact@icpchue.com</a> or <a href="https://t.me/ICPCHUE" className={link}>Telegram</a>.
                </p>
                {QUESTIONS.map((section) => (
                    <section key={section.title} className="mt-12">
                        <h2 className="text-2xl font-medium">{section.title}</h2>
                        <dl className="mt-4 divide-y divide-[var(--color-line)] border-y border-[var(--color-line)]">
                            {section.items.map(({ q, a }) => (
                                <div key={q} className="py-5">
                                    <dt className="text-lg font-medium">{q}</dt>
                                    <dd className="mt-1.5 leading-relaxed text-[var(--color-text-secondary)]">{a}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                ))}
                <p className="mt-10 flex flex-wrap gap-x-6 gap-y-2">
                    <a href={STORE} className={link}>Get the extension</a>
                    <Link href="/privacy" className={link}>Privacy</Link>
                    <Link href="/terms" className={link}>Terms</Link>
                </p>
            </div>
        </main>
    );
}
