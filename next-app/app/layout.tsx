import type { Metadata, Viewport } from "next";
import { DM_Sans, Geist_Mono } from "next/font/google";
import Script from "next/script";

import ClientVersionManager from '@/components/core/ClientVersionManager';
import "./globals.css";
import Providers from "@/components/core/Providers";
import AchievementToast from "@/components/achievements/AchievementToast";
import { Analytics } from "@vercel/analytics/next";
import ClientErrorReporter from "@/components/core/ClientErrorReporter";
import { SpeedInsights } from "@vercel/speed-insights/next";
import MicrosoftClarity from "@/components/core/MicrosoftClarity";
import GoogleAnalytics from "@/components/core/GoogleAnalytics";

const sans = DM_Sans({ subsets: ["latin"], variable: "--lp-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--lp-mono" });

export const metadata: Metadata = {
  metadataBase: new URL('https://icpchue.com'),
  title: {
    default: "ICPC HUE - Learn to solve problems with code",
    template: "%s | ICPC HUE"
  },
  description:
    "Free competitive programming training from the students of Horus University, open to everyone. Lessons, problem sheets, badges and a world leaderboard.",
  keywords: [
    "ICPC",
    "competitive programming",
    "Horus University",
    "coding",
    "algorithms",
    "Codeforces",
    "LeetCode",
  ],
  authors: [{ name: "ICPC HUE Team" }],
  creator: "ICPC HUE",
  publisher: "ICPC HUE",
  openGraph: {
    title: "ICPC HUE - Learn to solve problems with code",
    description:
      "Free competitive programming training from the students of Horus University, open to everyone. Lessons, problem sheets, badges and a world leaderboard.",
    url: "https://icpchue.com",
    siteName: "ICPC HUE",
    images: [
      {
        url: "/images/ui/link-2027.jpg",
        width: 1200,
        height: 630,
        alt: "ICPC HUE. Free for everyone.",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ICPC HUE - Learn to solve problems with code",
    description: "Free competitive programming training from the students of Horus University, open to everyone. Lessons, problem sheets, badges and a world leaderboard.",
    images: ["/images/ui/link-2027.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code', // User can replace this easily
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icpchue.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any', type: 'image/x-icon' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: ['/favicon.ico'],
  },
  manifest: "/manifest.json",
  alternates: {
    languages: {
      'en-US': 'https://icpchue.com',
    },
  },
};

// Multiple JSON-LD schemas for rich snippets
const jsonLdOrganization = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  '@id': 'https://icpchue.com/#organization',
  name: 'ICPC HUE',
  alternateName: 'ICPC Horus University Egypt',
  url: 'https://icpchue.com',
  logo: {
    '@type': 'ImageObject',
    url: 'https://icpchue.com/icons/icpchue.svg',
    width: 512,
    height: 512,
  },
  image: 'https://icpchue.com/images/ui/link-2027.jpg',
  description: 'First ICPC community at Horus University, Egypt. Training competitive programmers for ACM-ICPC contests.',
  sameAs: [
    'https://www.facebook.com/ICPC.HUE',
    'https://www.linkedin.com/company/icpc-hue',
    'https://www.instagram.com/icpchue',
    'https://x.com/ICPCHUE',
    'https://www.tiktok.com/@icpchue',
    'https://t.me/ICPCHUE'
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    email: 'contact@icpchue.com',
    contactType: 'customer support',
    availableLanguage: ['English', 'Arabic']
  },
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Damietta',
    addressCountry: 'EG'
  }
};

const jsonLdWebsite = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': 'https://icpchue.com/#website',
  name: 'ICPC HUE',
  url: 'https://icpchue.com',
  publisher: { '@id': 'https://icpchue.com/#organization' },
  inLanguage: ['en', 'ar'],
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://icpchue.com/sessions?q={search_term_string}'
    },
    'query-input': 'required name=search_term_string'
  }
};

const jsonLdCourse = {
  '@context': 'https://schema.org',
  '@type': 'Course',
  name: 'Competitive Programming Training',
  description: 'Comprehensive training program for ACM-ICPC covering algorithms, data structures, and problem-solving techniques.',
  provider: { '@id': 'https://icpchue.com/#organization' },
  educationalLevel: 'Beginner to Advanced',
  teaches: ['C++', 'Algorithms', 'Data Structures', 'Problem Solving', 'Competitive Programming'],
  availableLanguage: ['en', 'ar'],
  isAccessibleForFree: true,
  hasCourseInstance: {
    '@type': 'CourseInstance',
    courseMode: 'online',
    instructor: {
      '@type': 'Person',
      name: 'ICPC HUE Team'
    }
  }
};

const jsonLdBreadcrumb = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: 'https://icpchue.com'
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Sessions',
      item: 'https://icpchue.com/sessions'
    }
  ]
};

const allJsonLd = [jsonLdOrganization, jsonLdWebsite, jsonLdCourse, jsonLdBreadcrumb];

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#080808",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" translate="no" className={`${sans.variable} ${mono.variable} notranslate`} suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        {/* Browser auto-translate rewrites text nodes React owns and crashes the page (removeChild NotFoundError). */}
        <meta name="google" content="notranslate" />
        {process.env.NEXT_PUBLIC_SUPABASE_URL && <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} crossOrigin="anonymous" />}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // The dashboard's side panel is small unless this browser left it open, see .side-small
              try { if (localStorage.getItem('sidebarCollapsed') === 'false') document.documentElement.dataset.side = 'wide'; } catch (e) {}
              (function() {
                // If an extension or translator still moves nodes, skip the bad DOM call instead of crashing React.
                if (typeof Node === 'function' && Node.prototype) {
                  var originalRemoveChild = Node.prototype.removeChild;
                  Node.prototype.removeChild = function(child) {
                    if (child.parentNode !== this) return child;
                    return originalRemoveChild.apply(this, arguments);
                  };
                  var originalInsertBefore = Node.prototype.insertBefore;
                  Node.prototype.insertBefore = function(newNode, referenceNode) {
                    if (referenceNode && referenceNode.parentNode !== this) return newNode;
                    return originalInsertBefore.apply(this, arguments);
                  };
                }
              })();
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function shouldIgnore(msg, url) {
                  return (
                    (url && url.startsWith('chrome-extension://')) ||
                    (msg && (msg.indexOf('ethereum') !== -1 || msg.indexOf('Cannot redefine property') !== -1))
                  );
                }
                window.addEventListener('error', function(e) {
                  if (shouldIgnore(e.message, e.filename)) {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                  }
                }, true);
                window.addEventListener('unhandledrejection', function(e) {
                  var reason = e.reason;
                  var stack = reason && (reason.stack || reason.message || '');
                  if (stack && (stack.indexOf('chrome-extension://') !== -1 || stack.indexOf('ethereum') !== -1)) {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                  }
                }, true);
              })();
            `,
          }}
        />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        <Providers>
          {allJsonLd.map((schema, index) => (
            <script
              key={index}
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
            />
          ))}
          <ClientErrorReporter />
          <ClientVersionManager />
          <AchievementToast />

          {children}
          <Analytics />
          <SpeedInsights />
          <MicrosoftClarity />
          <GoogleAnalytics />
          {/* Cloudflare Web Analytics. DNS is not proxied through Cloudflare, so the
              beacon must be installed manually (automatic injection never runs). */}
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            strategy="lazyOnload"
            data-cf-beacon='{"token": "9681b7ceba1b42ab8f0892d5010661ca", "spa": true}'
          />
        </Providers>
      </body>
    </html>
  );
}
