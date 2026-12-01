"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDownRight, ArrowUpLeft, MessageCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { trackEvent } from "@/lib/api";

const SLIDES = [
  {
    image:
      "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=2000&q=85",
    tagAr: "تشكيلة شتاء 2026 • الجملة الفاخرة",
    tagEn: "WINTER 2026 CAMPAIGN • WHOLESALE",
    titleAr: "أناقة الشتاء بمعايير عالمية",
    titleEn: "ENGINEERED FOR WINTER LUXURY",
    subAr: "جاكيتات شتوية بتصاميم عصرية وخامات حرارية مقاومة للبرد القارس — ساريات كاملة جاهزة للشحن الدولي",
    subEn: "Architectural winter silhouettes crafted with thermal insulation — ready 16-piece series for global wholesale.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=2000&q=85",
    tagAr: "مباشرة من المصنع إلى متجرك",
    tagEn: "DIRECT FROM FACTORY TO BOUTIQUE",
    titleAr: "ساريات متكاملة بجميع الألوان",
    titleEn: "COMPLETE ASSORTED SERIES",
    subAr: "كل سارية تضم 16 قطعة مقسمة بعناية على المقاسات والألوان الأكثر مبيعاً في الأسواق",
    subEn: "Every series delivers 16 perfectly assorted pieces across bestselling winter shades and sizes.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=2000&q=85",
    tagAr: "إصدار حصري للتجار",
    tagEn: "EXCLUSIVE WHOLESALE DROP",
    titleAr: "جودة تصنع الفارق في مبيعاتك",
    titleEn: "CRAFTED TO SELL OUT FAST",
    subAr: "اختر موديلاتك بكل سهولة، حدد عدد الساريات، وأرسل طلبك المنظم عبر واتساب بضغطة زر",
    subEn: "Curate your wholesale order in seconds and send your structured manifest directly via WhatsApp.",
  },
];

export default function HeroShowcase() {
  const { lang, settings } = useStore();
  const isAr = lang === "ar";
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[index];
  const cleanPhone = settings.whatsAppNumber.replace(/\D/g, "");
  const directWaUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    isAr
      ? `السلام عليكم ${settings.brandNameAr}، أرغب بالتواصل بخصوص طلبات الجملة.`
      : `Hello ${settings.brandNameEn}, I would like to discuss wholesale orders.`
  )}`;

  const marqueeItems = isAr
    ? [
        settings.brandNameAr,
        "تشكيلة شتاء 2026",
        `كل سارية ${settings.defaultPiecesPerSeries || 16} قطعة`,
        "أسعار جملة مباشرة من المصدر",
        "شحن دولي سريع لجميع الدول",
        "جودة تصدير فاخرة",
      ]
    : [
        settings.brandNameEn.toUpperCase(),
        "WINTER 2026 COLLECTION",
        `${settings.defaultPiecesPerSeries || 16} PCS PER SERIES`,
        "DIRECT FACTORY WHOLESALE",
        "FAST WORLDWIDE EXPORT",
        "PREMIUM THERMAL OUTERWEAR",
      ];

  return (
    <>
      <section className="relative h-[92vh] min-h-[640px] max-h-[960px] w-full bg-[#0a0a0a] text-white overflow-hidden">
        {/* Background Slides with Ken Burns zoom */}
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
            className="absolute inset-0"
          >
            <img
              src={current.image}
              alt=""
              className="w-full h-full object-cover animate-ken-burns opacity-65"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-black/35 to-black/60" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-black/30" />
          </motion.div>
        </AnimatePresence>

        {/* Main Editorial Content */}
        <div className="relative z-10 h-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col justify-end pb-14 sm:pb-20 pt-32">
          <div className="max-w-3xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={`text-${index}`}
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="inline-flex items-center gap-3">
                  <span className="h-[1px] w-10 bg-white/70" />
                  <span className="text-[11px] sm:text-xs font-bold tracking-[0.25em] uppercase text-white/85">
                    {isAr ? current.tagAr : current.tagEn}
                  </span>
                </div>

                <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.08]">
                  {isAr ? current.titleAr : current.titleEn}
                </h1>

                <p className="text-sm sm:text-base lg:text-lg text-white/75 max-w-xl leading-relaxed font-normal">
                  {isAr ? current.subAr : current.subEn}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-3">
                  <a
                    href="#catalog"
                    className="group px-8 py-4 rounded-full bg-white text-[#0a0a0a] hover:bg-neutral-200 font-extrabold text-xs sm:text-sm tracking-wider uppercase flex items-center gap-2.5 transition"
                  >
                    <span>{isAr ? "استكشف التشكيلة" : "EXPLORE COLLECTION"}</span>
                    {isAr ? (
                      <ArrowUpLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                    )}
                  </a>

                  <a
                    href={directWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent("WhatsAppClick", undefined, "/hero")}
                    className="px-7 py-4 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center gap-2 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{isAr ? "تواصل مباشر واتساب" : "WHOLESALE DESK"}</span>
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Bar: Slide Controls + Editorial Metrics */}
          <div className="mt-12 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-8 sm:gap-12">
              <div>
                <div className="text-xl sm:text-2xl font-black">{settings.defaultPiecesPerSeries || 16}</div>
                <div className="text-[10px] sm:text-[11px] uppercase tracking-widest text-white/60">
                  {isAr ? "قطعة بالسارية" : "PCS / SERIES"}
                </div>
              </div>
              <div className="h-8 w-[1px] bg-white/15" />
              <div>
                <div className="text-xl sm:text-2xl font-black">100%</div>
                <div className="text-[10px] sm:text-[11px] uppercase tracking-widest text-white/60">
                  {isAr ? "جودة تصدير" : "EXPORT GRADE"}
                </div>
              </div>
              <div className="h-8 w-[1px] bg-white/15 hidden sm:block" />
              <div className="hidden sm:block">
                <div className="text-xl sm:text-2xl font-black">24/7</div>
                <div className="text-[10px] sm:text-[11px] uppercase tracking-widest text-white/60">
                  {isAr ? "شحن دولي مباشر" : "GLOBAL CARGO"}
                </div>
              </div>
            </div>

            {/* Slide Progress Indicators & Arrows */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {SLIDES.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setIndex(i)}
                    aria-label={`Slide ${i + 1}`}
                    className={`h-1 rounded-full transition-all duration-500 cursor-pointer ${
                      i === index ? "w-10 bg-white" : "w-4 bg-white/30 hover:bg-white/60"
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
                  className="w-9 h-9 rounded-full border border-white/25 hover:bg-white hover:text-black flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
                </button>
                <button
                  onClick={() => setIndex((prev) => (prev + 1) % SLIDES.length)}
                  className="w-9 h-9 rounded-full border border-white/25 hover:bg-white hover:text-black flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Infinite Luxury Marquee Ticker */}
      <div className="bg-[#0a0a0a] text-white border-y border-white/10 py-3.5 overflow-hidden select-none" dir="ltr">
        <div className="animate-marquee flex items-center gap-10">
          {[...marqueeItems, ...marqueeItems, ...marqueeItems, ...marqueeItems].map((text, idx) => (
            <div key={idx} className="flex items-center gap-10 shrink-0">
              <span className="text-xs font-bold tracking-[0.24em] uppercase text-white/85">
                {text}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
