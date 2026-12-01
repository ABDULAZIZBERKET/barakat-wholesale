import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";

const SITE_URL = "https://barakat-wholesale.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ملبوسات بركات | Barakat Wholesale — جاكيتات شتوية بالجملة",
    template: "%s | ملبوسات بركات",
  },
  description:
    "ملبوسات بركات (Barakat Wholesale) — بيع الجاكيتات الشتوية الفاخرة بالجملة (محير بناتي، محير صبياني، وسط، ولادي) بنظام السارية 16 قطعة مع شحن سريع لجميع الدول.",
  keywords: [
    "ملبوسات بركات",
    "بركات للألبسة",
    "Barakat Wholesale",
    "Barakat Jackets",
    "جاكيتات شتوية بالجملة",
    "جاكيتات أطفال بالجملة",
    "جاكيتات محير بالجملة",
    "جاكيتات ولادي شتوي",
    "جاكيتات بناتي شتوي",
    "ملابس شتوية جملة",
    "ساريات جاكيتات",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "ملبوسات بركات | Barakat Wholesale",
    title: "ملبوسات بركات | جاكيتات شتوية فاخرة للبيع بالجملة",
    description:
      "تشكيلة ملبوسات بركات الشتوية للبيع بالجملة — موديلات عصرية بنظام السارية 16 قطعة مع طلب سريع عبر واتساب وشحن دولي.",
    locale: "ar_AR",
    alternateLocale: ["en_US"],
  },
  twitter: {
    card: "summary_large_image",
    title: "ملبوسات بركات | Barakat Wholesale",
    description: "جاكيتات شتوية فاخرة للبيع بالجملة — ساريات 16 قطعة",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ملبوسات بركات",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: "ملبوسات بركات",
    alternateName: ["Barakat", "Barakat Wholesale", "بركات للألبسة الشتوية"],
    url: SITE_URL,
    description:
      "شركة ملبوسات بركات لبيع الجاكيتات الشتوية الفاخرة بالجملة بنظام السارية (16 قطعة) مع شحن دولي.",
    telephone: "+905368546310",
  };

  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="antialiased min-h-screen bg-white text-[#0a0a0a] selection:bg-black selection:text-white">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
