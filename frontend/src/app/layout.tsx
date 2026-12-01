import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";

const SITE_URL = "https://barakat-wholesale.vercel.app";
const OG_IMAGE =
  "https://res.cloudinary.com/otnik0ec/image/upload/c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/v1796136299/barakat-wholesale/m8cmtajzfkjd4oubx4jc.png";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "ملبوسات بركات",
  title: {
    default: "ملبوسات بركات — جاكيتات شتوية فاخرة للبيع بالجملة",
    template: "%s | ملبوسات بركات",
  },
  description:
    "ملبوسات بركات لبيع وتصدير الجاكيتات الشتوية الفاخرة بالجملة (محير بناتي، محير صبياني، وسط بناتي، وسط صبياني، ولادي) بنظام السارية 16 قطعة مع أسعار مصنع وشحن سريع لجميع الدول.",
  keywords: [
    "ملبوسات بركات",
    "شركة ملبوسات بركات",
    "بركات للألبسة",
    "بركات للجاكيتات",
    "بركات جملة",
    "جاكيتات شتوية بالجملة",
    "بيع جاكيتات بالجملة",
    "جاكيتات أطفال بالجملة",
    "جاكيتات محير بناتي جملة",
    "جاكيتات محير صبياني جملة",
    "جاكيتات وسط بناتي",
    "جاكيتات وسط صبياني",
    "جاكيتات ولادي شتوي جملة",
    "جاكيتات بناتي شتوي جملة",
    "ملابس شتوية جملة",
    "جملة ملابس أطفال شتوي",
    "مصنع جاكيتات شتوية",
    "تصدير جاكيتات شتوية",
    "ساريات جاكيتات 16 قطعة",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "ملبوسات بركات",
    title: "ملبوسات بركات — جاكيتات شتوية فاخرة للبيع بالجملة",
    description:
      "تشكيلة ملبوسات بركات الشتوية للبيع بالجملة — موديلات محير ووسط وولادي بنظام السارية 16 قطعة مع طلب مباشر عبر واتساب وشحن دولي.",
    locale: "ar_AR",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "ملبوسات بركات — جاكيتات شتوية بالجملة",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ملبوسات بركات — جاكيتات شتوية بالجملة",
    description: "جاكيتات شتوية فاخرة للبيع بالجملة — ساريات 16 قطعة مع شحن دولي",
    images: [OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.json",
  icons: {
    icon: "https://res.cloudinary.com/otnik0ec/image/upload/v1796136296/barakat-wholesale/joqtvrsohbgs2r0usxlc.png",
    apple: "https://res.cloudinary.com/otnik0ec/image/upload/v1796136295/barakat-wholesale/pkdg7wcp2bocqxmdv1j1.png",
  },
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
  // Explicit WebSite Schema so Google displays "ملبوسات بركات" as the official Site Name instead of "Vercel"
  const webSiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ملبوسات بركات",
    alternateName: "شركة ملبوسات بركات للجملة",
    url: SITE_URL,
  };

  const storeJsonLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: "ملبوسات بركات",
    alternateName: ["شركة ملبوسات بركات", "بركات للألبسة الشتوية", "بركات جاكيتات جملة"],
    url: SITE_URL,
    image: OG_IMAGE,
    description:
      "شركة ملبوسات بركات لبيع وتصدير الجاكيتات الشتوية الفاخرة بالجملة (محير بناتي، محير صبياني، وسط، ولادي) بنظام السارية 16 قطعة.",
    telephone: "+905368546310",
    priceRange: "$$",
    areaServed: [
      "Turkey",
      "Saudi Arabia",
      "Iraq",
      "Jordan",
      "United Arab Emirates",
      "Kuwait",
      "Qatar",
      "Egypt",
      "Syria",
      "Lebanon",
      "Libya",
      "Europe",
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "ما هي ملبوسات بركات وما هي منتجاتها؟",
        acceptedAnswer: {
          "@type": "Answer",
          text: "ملبوسات بركات متخصصة في تصنيع وبيع الجاكيتات الشتوية الفاخرة بالجملة لمختلف الأعمار: محير بناتي، محير صبياني، وسط بناتي، وسط صبياني، وب ب ولادي وبناتي.",
        },
      },
      {
        "@type": "Question",
        name: "كم عدد القطع في السارية الواحدة لدى ملبوسات بركات؟",
        acceptedAnswer: {
          "@type": "Answer",
          text: "كل سارية جملة تحتوي على 16 قطعة مرتبة بمقاسات كاملة وألوان متنوعة جاهزة للعرض المباشر في المتاجر.",
        },
      },
      {
        "@type": "Question",
        name: "ما هي النمر والمقاسات المتوفرة للجاكيتات الشتوية؟",
        acceptedAnswer: {
          "@type": "Answer",
          text: "تتوفر النمر الكاملة حسب القسم: الولادي (3 - 4 - 5 - 6)، الوسط (7 - 8 - 9 - 10)، والمحير (11 - 12 - 13 - 14).",
        },
      },
      {
        "@type": "Question",
        name: "كيف أطلب الجاكيتات بالجملة وهل يتوفر شحن دولي؟",
        acceptedAnswer: {
          "@type": "Answer",
          text: "اختر الموديلات المطلوبة وحدد عدد الساريات في سلة الجملة ثم اضغط إرسال عبر واتساب، ويتم التواصل فوراً لتأكيد الطلب وترتيب الشحن السريع لجميع الدول.",
        },
      },
    ],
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
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      </head>
      <body className="antialiased min-h-screen bg-white text-[#0a0a0a] selection:bg-black selection:text-white">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
