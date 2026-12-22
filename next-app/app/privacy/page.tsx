import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy Policy | ICPC HUE' };

const SECTIONS: { title: string; items: string[] }[] = [
    {
        title: 'What the website collects',
        items: [
            'Account and application details: name, student ID, email, phone number and the other answers you submit when you apply or register.',
            'If you sign up with Google: your name, your email address and the account number Google gives us, and the country you choose. We never see your Google password and get no access to your mail, files or contacts.',
            'The feedback you send us about the site, with your name.',
            'Training activity: your Codeforces handle, solved problems, submissions and the code you save or run.',
            'Usage of the training dashboard: pages visited, clicks, time on each problem, and the code you type, paste and run. Mentors use this to help you and to check that submitted solutions are your own work. Screen recordings and click maps are processed by Microsoft Clarity and are tied to your account number, not your name or email. Password fields are never recorded.',
        ],
    },
    {
        title: 'What the Verdict Helper browser extension handles',
        items: [
            'Codeforces session cookies: read to check whether you are logged in to Codeforces and to notice when the login changes. A copy is kept in the extension storage on your own device. Cookies and passwords are never sent to us.',
            'Your Codeforces handle, your own submission list and the source code of your submissions: read from codeforces.com and passed to the ICPC HUE or Verdict page you are using, which saves them to your account to track progress.',
            'Code you choose to submit: held in the browser session for up to 10 minutes and filled into the Codeforces submit page.',
            'To read these pages the extension may open a Codeforces tab. It does not read your browsing history or other websites.',
        ],
    },
    {
        title: 'How the data is used and shared',
        items: [
            'It is used only to run the training program: accounts, progress tracking, mentoring, leaderboards, achievements and academic honesty.',
            'We do not sell your data and do not use it for advertising or credit decisions.',
            'It is processed by the services that run the platform: Supabase (login and database), Amazon Web Services (hosting and code execution), Cloudflare (network), Microsoft Clarity (usage recordings) and Brevo (email).',
            'The use of information received by the Verdict Helper extension adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements.',
        ],
    },
    {
        title: 'Your choices',
        items: [
            'You can change your profile and leaderboard visibility in your account settings.',
            'Removing the extension deletes the data it stored in your browser.',
            'To get a copy of your data, correct it or delete it, email contact@icpchue.com.',
        ],
    },
];

export default function PrivacyPolicy() {
    return (
        <main className="min-h-screen bg-[var(--color-page)] text-white px-5 pb-16 pt-32 font-sans sm:px-8">
            <div className="mx-auto max-w-3xl">
                <h1 className="mb-3 text-4xl font-medium text-[#E8C15A]">Privacy Policy</h1>
                <p className="text-sm text-[var(--color-text-secondary)]">Last updated: December 2026</p>
                <p className="mt-6 text-white">This policy covers the ICPC HUE website (icpchue.com), a student-led competitive programming community, and its Verdict Helper browser extension.</p>
                {SECTIONS.map(section => (
                    <section key={section.title} className="mt-10">
                        <h2 className="mb-3 text-xl font-medium text-white">{section.title}</h2>
                        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-[var(--color-text-secondary)]">
                            {section.items.map(item => <li key={item}>{item}</li>)}
                        </ul>
                    </section>
                ))}
                <p className="mt-10 text-[var(--color-text-secondary)]">
                    Questions: <a href="mailto:contact@icpchue.com" className="text-[#E8C15A] underline underline-offset-4">contact@icpchue.com</a>
                </p>
            </div>
        </main>
    );
}
