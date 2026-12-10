import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import "@/styles/globals.css";
import Navbar from "@/components/Navbar";
import ScrollProgress from "@/components/ScrollProgress";
import Footer from "@/components/Footer";
import FloatingStackDock from "@/components/tools/FloatingStackDock";
import { AuthProvider } from "@/lib/AuthProvider";
import { getSiteUrl } from "@/lib/site-url";
import { getApprovedSuccessToolCount } from "@/lib/tool-count";
import Script from "next/script";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-sora",
  display: "swap",
});

const siteName = "The Cloud Rain";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  const toolCount = await getApprovedSuccessToolCount();
  const description = `Browse ${toolCount}+ curated open-source tools and developer resources. Discover self-hosted software, SaaS alternatives, GitHub stars, and source code links.`;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: "The Cloud Rain | Curated Open-Source Tools & SaaS Alternatives",
      template: "%s | The Cloud Rain"
    },
    description,
    applicationName: siteName,
    category: "technology",
    alternates: {
      types: {
        "application/rss+xml": `${siteUrl}/feed.xml`,
        "text/plain": `${siteUrl}/llms.txt`,
      },
    },
    openGraph: {
      type: "website",
      url: siteUrl,
      siteName,
      title: "The Cloud Rain | Curated Open-Source Tools & SaaS Alternatives",
      description,
      locale: "en_US",
      images: [
        {
          url: `${siteUrl}/og-image.png`,
          width: 1200,
          height: 630,
          alt: "The Cloud Rain - Open Source Tools Directory"
        }
      ]
    },
    twitter: {
      card: "summary_large_image",
      title: "The Cloud Rain | Curated Open-Source Tools & SaaS Alternatives",
      description,
      site: "@TheCloudRain_",
      images: [`${siteUrl}/og-image.png`]
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1
      }
    }
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const siteUrl = getSiteUrl();
  const toolCount = await getApprovedSuccessToolCount();

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: siteName,
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/icon.svg`,
          width: 512,
          height: 512
        },
        description:
          `A curated directory of ${toolCount}+ open-source tools and developer resources, with project details and source links.`,
        sameAs: [
          "https://x.com/TheCloudRain_",
          "https://github.com/Dineshwev/hidden-open-source-tools",
          "https://dev.to/dinesh_regar"
        ],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "Customer Support",
          url: `${siteUrl}/contact`
        }
      },
      {
        "@type": "WebSite",
        name: siteName,
        url: siteUrl,
        description:
          "A directory of open-source tools and developer resources, with comparisons and practical project guides.",
        inLanguage: "en",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/free-tools?search={search_term_string}`
          },
          "query-input": "required name=search_term_string"
        }
      }
    ]
  };

  return (
    <html
      lang="en"
      className={`dark ${plusJakartaSans.variable} ${sora.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta
          name="impact-site-verification"
          {...({ value: "fc059f62-4d70-4e69-bd1b-d27f6db31072" } as Record<string, string>)}
        />
        <meta
          name="impact-site-verification"
          {...({ value: "1fba7df2-c03c-402b-ba90-b6842a2d8b5a" } as Record<string, string>)}
        />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="The Cloud Rain - Open-Source Tools &amp; SaaS Alternatives"
          href="/feed.xml"
        />
        <link
          rel="alternate"
          type="text/plain"
          title="The Cloud Rain - LLMs.txt AI Index"
          href="/llms.txt"
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <Script defer data-domain="thecloudrain.org" src="https://plausible.io/js/script.js" strategy="afterInteractive" />
      </head>
      <body className="flex min-h-screen flex-col">
        <AuthProvider>
          <Navbar />
          <ScrollProgress />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-8 pt-4">{children}</main>
          <FloatingStackDock />
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
