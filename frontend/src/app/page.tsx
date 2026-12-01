"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Search,
  MessageCircle,
  ShoppingBag,
  MapPin,
  Phone,
  ArrowUpRight,
  ShieldCheck,
  Layers,
  Globe2,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import HeroShowcase from "@/components/HeroShowcase";
import CartDrawer from "@/components/CartDrawer";
import JacketCard from "@/components/JacketCard";
import JacketModal from "@/components/JacketModal";
import ProgressiveImage from "@/components/ProgressiveImage";
import MobileBottomNav from "@/components/MobileBottomNav";
import { getOptimizedImageUrl } from "@/lib/imageOptimizer";
import { useStore } from "@/context/StoreContext";
import { apiFetch, trackEvent } from "@/lib/api";
import { Category, Jacket } from "@/lib/types";

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  puffer: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85",
  "long-coats": "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=85",
  parkas: "https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=900&q=85",
  leather: "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=900&q=85",
  wool: "https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=900&q=85",
};

export default function StorefrontPage() {
  const { lang, settings, setCartOpen, totalSeries, totalPieces } = useStore();
  const isAr = lang === "ar";

  const [jackets, setJackets] = useState<Jacket[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [visibleCount, setVisibleCount] = useState<number>(6);
  const [selectedJacket, setSelectedJacket] = useState<Jacket | null>(null);
  const [craftSlideIdx, setCraftSlideIdx] = useState(0);

  // Reset visible count cleanly whenever user filters by category or searches
  useEffect(() => {
    setVisibleCount(typeof window !== "undefined" && window.innerWidth >= 1024 ? 8 : 6);
  }, [selectedCategory, search]);

  const craftSlides = useMemo(() => {
    try {
      const parsed = JSON.parse(settings.craftsmanshipImagesJson || "[]");
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
    } catch {}
    return [
      settings.craftsmanshipImageUrl ||
        "https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1400&q=85",
    ];
  }, [settings.craftsmanshipImagesJson, settings.craftsmanshipImageUrl]);

  useEffect(() => {
    if (craftSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCraftSlideIdx((prev) => (prev + 1) % craftSlides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [craftSlides.length]);

  useEffect(() => {
    // Load instant local cache first (0ms render, zero eye-straining flash!)
    try {
      const cachedJ = localStorage.getItem("barakat_jackets_cache");
      const cachedC = localStorage.getItem("barakat_cats_cache");
      if (cachedJ && cachedC) {
        setJackets(JSON.parse(cachedJ));
        setCategories(JSON.parse(cachedC));
        setLoading(false);
      }
    } catch {}

    trackEvent("PageView", undefined, "/");

    // Non-blocking independent fetches so categories & jackets appear immediately as each arrives
    apiFetch<Category[]>("/api/jackets/categories")
      .then((cData) => {
        setCategories(cData);
        try { localStorage.setItem("barakat_cats_cache", JSON.stringify(cData)); } catch {}
      })
      .catch(console.error);

    apiFetch<Jacket[]>("/api/jackets")
      .then((jData) => {
        setJackets(jData);
        try { localStorage.setItem("barakat_jackets_cache", JSON.stringify(jData)); } catch {}
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const trendingJackets = useMemo(() => {
    return [...jackets]
      .sort((a, b) => b.orderedSeriesCount - a.orderedSeriesCount || b.clicksCount - a.clicksCount)
      .slice(0, 4);
  }, [jackets]);

  const filteredJackets = useMemo(() => {
    let list = [...jackets];
    if (selectedCategory !== "all") {
      list = list.filter((j) => j.categorySlug === selectedCategory);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (j) =>
          j.modelCode.toLowerCase().includes(q) ||
          j.nameAr.toLowerCase().includes(q) ||
          j.nameEn.toLowerCase().includes(q)
      );
    }
    if (sortBy === "most_requested") {
      list.sort((a, b) => b.orderedSeriesCount - a.orderedSeriesCount || b.clicksCount - a.clicksCount);
    } else if (sortBy === "most_viewed") {
      list.sort((a, b) => b.viewsCount - a.viewsCount);
    } else if (sortBy === "price_asc") {
      list.sort((a, b) => a.finalPricePerPiece - b.finalPricePerPiece);
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => b.finalPricePerPiece - a.finalPricePerPiece);
    }
    return list;
  }, [jackets, selectedCategory, search, sortBy]);

  const handleSelectCategoryCard = (slug: string) => {
    setSelectedCategory(slug);
    const el = document.getElementById("catalog");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const cleanPhone = settings.whatsAppNumber.replace(/\D/g, "");
  const directWaUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    isAr
      ? `السلام عليكم ${settings.brandNameAr}، أرغب بالتواصل بخصوص طلبات الجملة.`
      : `Hello ${settings.brandNameEn}, I would like to discuss wholesale orders.`
  )}`;

  // Luxury Fullscreen Maintenance / Under Update Page when paused from Admin Dashboard
  if (settings.isMaintenanceMode) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06),transparent_65%)] pointer-events-none" />
        <div className="relative z-10 max-w-xl w-full space-y-8">
          <div className="flex justify-center">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={isAr ? settings.brandNameAr : settings.brandNameEn}
                className="h-20 sm:h-24 max-w-[260px] object-contain"
              />
            ) : (
              <div className="text-3xl sm:text-4xl font-black tracking-[0.25em] uppercase">
                {isAr ? settings.brandNameAr : settings.brandNameEn}
              </div>
            )}
          </div>

          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-white/20 bg-white/5 text-xs font-bold tracking-[0.2em] uppercase text-white/80">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>{isAr ? "الموقع تحت التحديث" : "UNDER MAINTENANCE"}</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-black leading-tight">
              {isAr ? "نجهّز لكم الأفضل الآن" : "WE'LL BE BACK SOON"}
            </h1>
            <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-md mx-auto">
              {isAr
                ? settings.maintenanceMessageAr || "الموقع حالياً تحت التحديث والتطوير — سوف نعود بأقرب وقت ممكن"
                : settings.maintenanceMessageEn || "Our website is currently under maintenance — we will be back shortly"}
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={directWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-7 py-3.5 rounded-full bg-white text-black hover:bg-neutral-200 font-extrabold text-xs tracking-wider uppercase flex items-center gap-2 transition"
            >
              <MessageCircle className="w-4 h-4" />
              {isAr ? "تواصل معنا عبر واتساب الآن" : "CONTACT US ON WHATSAPP"}
            </a>
          </div>

          <div className="pt-8 border-t border-white/10 text-[11px] tracking-widest uppercase text-white/40">
            © {new Date().getFullYear()} {settings.brandNameAr} ({settings.brandNameEn})
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0a0a0a]">
      <Navbar />
      <CartDrawer />
      <JacketModal jacket={selectedJacket} onClose={() => setSelectedJacket(null)} />

      {/* 1. Cinematic Full-Viewport Hero + Luxury Marquee */}
      <HeroShowcase />

      {/* 2. Visual Category Lookbook Bento Grid */}
      {categories.length > 0 && (
        <section id="categories" className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="text-[11px] font-bold tracking-[0.25em] uppercase text-neutral-400">
                {isAr ? "تصفح حسب القسم" : "SHOP BY CATEGORY"}
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight mt-1">
                {isAr ? "أقسام تشكيلة الشتاء" : "WINTER LOOKBOOK CATEGORIES"}
              </h2>
            </div>
            <button
              onClick={() => handleSelectCategoryCard("all")}
              className="text-xs font-extrabold tracking-widest uppercase border-b-2 border-black pb-1 self-start sm:self-auto hover:opacity-60 transition cursor-pointer"
            >
              {isAr ? "عرض كل الموديلات" : "VIEW ALL MODELS"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat, idx) => {
              const catJacket = jackets.find((j) => j.categorySlug === cat.slug && j.images?.length > 0);
              const imgUrl =
                catJacket?.images?.[0] ||
                CATEGORY_FALLBACK_IMAGES[cat.slug] ||
                "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85";

              return (
                <motion.button
                  key={cat.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: idx * 0.06 }}
                  onClick={() => handleSelectCategoryCard(cat.slug)}
                  className="group relative aspect-[3/4] overflow-hidden bg-neutral-900 text-white text-start cursor-pointer"
                >
                  <div className="w-full h-full opacity-80 group-hover:scale-110 transition-transform duration-700 ease-out">
                    <ProgressiveImage
                      src={imgUrl}
                      alt={isAr ? cat.nameAr : cat.nameEn}
                      width={650}
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-white/70">
                        {cat.jacketsCount} {isAr ? "موديلات" : "MODELS"}
                      </div>
                      <div className="font-extrabold text-base sm:text-lg leading-tight mt-0.5">
                        {isAr ? cat.nameAr : cat.nameEn}
                      </div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-md group-hover:bg-white group-hover:text-black flex items-center justify-center transition">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Trending / Most Requested Spotlight (Compact Horizontal Swipe Carousel on Mobile) */}
      {trendingJackets.length > 0 && (
        <section id="trending" className="bg-[#f5f4f0] py-10 sm:py-14 border-y border-neutral-200/80">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <div className="text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-500">
                  {isAr ? "اختيار التجار الأول" : "TOP WHOLESALE PICKS"}
                </div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-0.5">
                  {isAr ? "الأكثر طلباً هذا الموسم" : "MOST REQUESTED"}
                </h2>
              </div>
              <span className="text-[11px] font-bold text-neutral-500 md:hidden">
                {isAr ? "اسحب ←" : "Swipe →"}
              </span>
              <span className="hidden md:inline text-xs font-bold text-neutral-500">
                {isAr ? "اضغط على أي موديل للمعاينة والطلب السريع" : "Click any model for quick preview"}
              </span>
            </div>

            <div className="flex lg:grid lg:grid-cols-4 gap-3.5 sm:gap-5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-2 -mx-4 px-4 lg:mx-0 lg:px-0">
              {trendingJackets.map((jacket, i) => (
                <motion.div
                  key={jacket.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.06 }}
                  onClick={() => {
                    trackEvent("JacketClick", jacket.id, `/trending/${jacket.modelCode}`);
                    setSelectedJacket(jacket);
                  }}
                  className="group relative bg-white overflow-hidden cursor-pointer border border-neutral-200/70 hover:border-black transition-colors shrink-0 w-[62vw] sm:w-[240px] lg:w-auto snap-start"
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
                    <div className="w-full h-full group-hover:scale-105 transition-transform duration-700">
                      <ProgressiveImage
                        src={jacket.images?.[0] || "https://via.placeholder.com/600"}
                        alt={jacket.nameEn}
                        width={520}
                      />
                    </div>
                    <div className="absolute top-2.5 start-2.5 bg-black text-white text-xs sm:text-sm font-black w-8 h-8 flex items-center justify-center">
                      0{i + 1}
                    </div>
                  </div>
                  <div className="p-3 sm:p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-extrabold tracking-widest text-neutral-400">
                        {jacket.modelCode}
                      </div>
                      <div className="font-bold text-xs sm:text-sm text-black truncate mt-0.5">
                        {isAr ? jacket.nameAr : jacket.nameEn}
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 shrink-0 text-neutral-400 group-hover:text-black transition" />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Main Wholesale Collection Catalog */}
      <main id="catalog" className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-10">
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold tracking-[0.25em] uppercase text-neutral-400">
                {isAr ? "كتالوج الجملة الكامل" : "COMPLETE WHOLESALE CATALOG"}
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight mt-1">
                {isAr ? "جميع موديلات الشتاء" : "ALL WINTER MODELS"}
              </h2>
            </div>

            {/* Minimalist Search & Sort */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? "ابحث برقم الموديل أو الاسم..." : "Search model code or name..."}
                  className="w-full ps-10 pe-4 py-2.5 border border-neutral-300 text-xs sm:text-sm focus:outline-none focus:border-black transition"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2.5 border border-neutral-300 text-xs sm:text-sm bg-white font-bold focus:outline-none focus:border-black"
              >
                <option value="newest">{isAr ? "الأحدث أولاً" : "NEWEST FIRST"}</option>
                <option value="most_requested">{isAr ? "الأكثر طلباً" : "MOST REQUESTED"}</option>
                <option value="most_viewed">{isAr ? "الأكثر مشاهدة" : "MOST VIEWED"}</option>
                <option value="price_asc">{isAr ? "السعر: الأقل للأعلى" : "PRICE: LOW TO HIGH"}</option>
                <option value="price_desc">{isAr ? "السعر: الأعلى للأقل" : "PRICE: HIGH TO LOW"}</option>
              </select>
            </div>
          </div>

          {/* Clean Sticky Underline Category Tabs */}
          <div className="sticky top-[80px] sm:top-[96px] z-20 bg-white/95 backdrop-blur-md -mx-4 px-4 sm:mx-0 sm:px-0 pt-2 pb-3 border-b border-neutral-200 flex items-center gap-6 overflow-x-auto">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`text-xs sm:text-sm font-extrabold tracking-wide uppercase shrink-0 pb-2 -mb-[13px] border-b-2 transition cursor-pointer ${
                selectedCategory === "all"
                  ? "border-black text-black"
                  : "border-transparent text-neutral-400 hover:text-black"
              }`}
            >
              {isAr ? `الكل (${jackets.length})` : `ALL (${jackets.length})`}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`text-xs sm:text-sm font-extrabold tracking-wide uppercase shrink-0 pb-2 -mb-[13px] border-b-2 transition cursor-pointer ${
                  selectedCategory === cat.slug
                    ? "border-black text-black"
                    : "border-transparent text-neutral-400 hover:text-black"
                }`}
              >
                {isAr ? cat.nameAr : cat.nameEn}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid with Calm Luxury Loading State */}
        {loading ? (
          <div className="space-y-8 py-6">
            <div className="flex flex-col items-center justify-center gap-3 py-6">
              <div className="w-8 h-8 rounded-full border-2 border-neutral-200 border-t-black animate-spin" />
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-neutral-500">
                {isAr ? "جاري تجهيز تشكيلة ملبوسات بركات..." : "LOADING BARAKAT COLLECTION..."}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="space-y-3">
                  <div className="aspect-[3/4] bg-gradient-to-br from-[#f5f4f0] to-[#eceae4] rounded-sm" />
                  <div className="h-3 w-2/3 bg-[#f0eee9] rounded" />
                  <div className="h-3 w-1/3 bg-[#f5f4f0] rounded" />
                </div>
              ))}
            </div>
          </div>
        ) : filteredJackets.length === 0 ? (
          <div className="text-center py-24 bg-[#f5f4f0]">
            <p className="text-neutral-700 font-bold text-base">
              {isAr ? "لا توجد موديلات مطابقة للبحث حالياً" : "No matching jacket models found"}
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-12">
              {filteredJackets.slice(0, visibleCount).map((jacket) => (
                <JacketCard
                  key={jacket.id}
                  jacket={jacket}
                  onOpenDetail={(j) => setSelectedJacket(j)}
                />
              ))}
            </div>

            {/* Smart Progressive Load More Controls */}
            {filteredJackets.length > visibleCount ? (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 6)}
                  className="px-8 py-4 rounded-full bg-[#0a0a0a] hover:bg-neutral-800 text-white font-extrabold text-xs sm:text-sm tracking-wider uppercase transition cursor-pointer shadow-lg"
                >
                  {isAr
                    ? `عرض المزيد من الموديلات (باقي ${filteredJackets.length - visibleCount})`
                    : `LOAD MORE (${filteredJackets.length - visibleCount} REMAINING)`}
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredJackets.length)}
                  className="px-6 py-4 rounded-full border border-neutral-300 hover:border-black text-black font-bold text-xs sm:text-sm tracking-wider uppercase transition cursor-pointer"
                >
                  {isAr ? `عرض الكل (${filteredJackets.length})` : `SHOW ALL (${filteredJackets.length})`}
                </button>
              </div>
            ) : filteredJackets.length > 8 ? (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setVisibleCount(6);
                    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="px-6 py-3 rounded-full border border-neutral-300 hover:border-black text-neutral-700 hover:text-black font-bold text-xs tracking-wider uppercase transition cursor-pointer"
                >
                  {isAr ? "عرض أقل ↑" : "SHOW LESS ↑"}
                </button>
              </div>
            ) : null}
          </div>
        )}
      </main>

      {/* 5. Editorial Craftsmanship & Why Barakat Section */}
      <section className="bg-[#0a0a0a] text-white">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2">
          <div className="relative min-h-[440px] lg:min-h-[620px] overflow-hidden bg-black">
            <AnimatePresence mode="wait">
              <motion.img
                key={craftSlides[craftSlideIdx % craftSlides.length]}
                src={getOptimizedImageUrl(craftSlides[craftSlideIdx % craftSlides.length], 1200)}
                alt="Craftsmanship"
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 0.88, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.1, ease: "easeOut" }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25 pointer-events-none" />
            <div className="absolute bottom-8 start-8 end-8 z-10 flex items-end justify-between gap-4">
              <div>
                <div className="text-[11px] font-bold tracking-[0.25em] uppercase text-white/70">
                  {isAr ? "معايير تصدير عالمية" : "EXPORT GRADE STANDARDS"}
                </div>
                <div className="text-2xl sm:text-3xl font-black mt-1">
                  {isAr ? "تصميم يدوم لسنوات" : "BUILT FOR EXTREME WINTERS"}
                </div>
              </div>
              {craftSlides.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {craftSlides.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCraftSlideIdx(i)}
                      aria-label={`Showcase slide ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-500 cursor-pointer ${
                        i === craftSlideIdx % craftSlides.length
                          ? "w-8 bg-white"
                          : "w-3 bg-white/35 hover:bg-white/65"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="p-8 sm:p-14 lg:p-20 flex flex-col justify-center space-y-8">
            <div className="space-y-3">
              <span className="text-[11px] font-bold tracking-[0.25em] uppercase text-white/50">
                {isAr ? `لماذا ${settings.brandNameAr}؟` : `WHY ${settings.brandNameEn.toUpperCase()}?`}
              </span>
              <h2 className="text-3xl sm:text-4xl font-black leading-tight">
                {isAr
                  ? "شريكك الموثوق لتجارة الجاكيتات الشتوية بالجملة"
                  : "YOUR TRUSTED PARTNER IN WHOLESALE OUTERWEAR"}
              </h2>
              <p className="text-sm text-white/65 leading-relaxed">
                {isAr ? settings.taglineAr : settings.taglineEn}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="border-t border-white/15 pt-4 space-y-1.5">
                <ShieldCheck className="w-5 h-5 text-white" />
                <div className="font-extrabold text-sm">{isAr ? "خامات حرارية عالية" : "Thermal Insulation"}</div>
                <p className="text-xs text-white/55 leading-relaxed">
                  {isAr ? "أقمشة مقاومة للماء والرياح مع تبطين دافئ ومريح." : "Waterproof & windproof fabrics with premium thermal fill."}
                </p>
              </div>
              <div className="border-t border-white/15 pt-4 space-y-1.5">
                <Layers className="w-5 h-5 text-white" />
                <div className="font-extrabold text-sm">
                  {isAr ? "أسعار جملة تنافسية مباشرة" : "Direct Factory Pricing"}
                </div>
                <p className="text-xs text-white/55 leading-relaxed">
                  {isAr
                    ? "أسعار مباشرة من المصدر تضمن أعلى هامش ربح لمتجرك."
                    : "Direct-from-source pricing engineered to maximize your retail margin."}
                </p>
              </div>
              <div className="border-t border-white/15 pt-4 space-y-1.5">
                <Globe2 className="w-5 h-5 text-white" />
                <div className="font-extrabold text-sm">{isAr ? "شحن دولي لجميع الدول" : "Worldwide Cargo"}</div>
                <p className="text-xs text-white/55 leading-relaxed">
                  {isAr ? "تغليف احترافي وشحن بري وبحري وجوي سريع." : "Fast international freight with secure export packing."}
                </p>
              </div>
              <div className="border-t border-white/15 pt-4 space-y-1.5">
                <Sparkles className="w-5 h-5 text-white" />
                <div className="font-extrabold text-sm">
                  {isAr ? "فحص جودة دقيق قبل الشحن" : "Strict Quality Control"}
                </div>
                <p className="text-xs text-white/55 leading-relaxed">
                  {isAr
                    ? "مراجعة شاملة للخياطة والتبطين والتغليف قبل تسليم كل طلبية."
                    : "Every jacket is inspected for stitching, lining, and finish before dispatch."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. 3-Step Wholesale Process */}
      <section id="how-it-works" className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-24">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
          <div className="text-[11px] font-bold tracking-[0.25em] uppercase text-neutral-400">
            {isAr ? "طلب سلس وسريع" : "SEAMLESS WHOLESALE PROCESS"}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
            {isAr ? "كيف تطلب بالجملة في 3 خطوات" : "HOW TO ORDER IN 3 SIMPLE STEPS"}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              num: "01",
              titleAr: "اختر الموديلات والساريات",
              titleEn: "Select Models & Series",
              descAr: "تصفح التشكيلة وحدد عدد الساريات لكل موديل (كل سارية 16 قطعة تشمل جميع الألوان).",
              descEn: "Browse the catalog and pick how many 16-piece series you need for each model.",
            },
            {
              num: "02",
              titleAr: "أرسل السلة عبر واتساب",
              titleEn: "Send Bag via WhatsApp",
              descAr: "اضغط على السلة وأرسل كل الموديلات المختارة مرتبة بأرقامها وكمياتها برسالة واحدة.",
              descEn: "Open your bag and send all selected model codes and series quantities in one neat message.",
            },
            {
              num: "03",
              titleAr: "تأكيد فوري وشحن مباشر",
              titleEn: "Fast Confirmation & Shipping",
              descAr: "نتواصل معك فوراً لتأكيد السعر النهائي وترتيب التجهيز والشحن لبلدك بأسرع وقت.",
              descEn: "We confirm final wholesale pricing immediately and dispatch your shipment worldwide.",
            },
          ].map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.1 }}
              className="p-8 bg-[#f5f4f0] border border-neutral-200/80 space-y-4"
            >
              <div className="text-4xl font-black text-neutral-300">{step.num}</div>
              <h3 className="text-lg font-extrabold text-black">
                {isAr ? step.titleAr : step.titleEn}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {isAr ? step.descAr : step.descEn}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 6.5. SEO-Rich Wholesale FAQ Section */}
      <section className="bg-[#f5f4f0] border-t border-neutral-200/80 py-16 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-8">
          <div className="text-center mb-10 space-y-2">
            <div className="text-[11px] font-bold tracking-[0.25em] uppercase text-neutral-400">
              {isAr ? "أسئلة شائعة للتجار" : "WHOLESALE FAQ"}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              {isAr ? `كل ما يهمك عن ${settings.brandNameAr} للجملة` : `EVERYTHING ABOUT ${settings.brandNameEn.toUpperCase()} WHOLESALE`}
            </h2>
          </div>

          <div className="space-y-3">
            {[
              {
                qAr: "ما هي ملبوسات بركات وما هي الموديلات المتوفرة؟",
                aAr: "ملبوسات بركات (Barakat Wholesale) متخصصة في الجاكيتات الشتوية الفاخرة للبيع بالجملة بجميع الفئات: محير بناتي، محير صبياني، وسط بناتي، وسط صبياني، وولادي (ب ب) بأحدث القصّات والخامات المقاومة للبرد.",
                qEn: "What does Barakat Wholesale specialize in?",
                aEn: "Barakat Wholesale specializes in luxury winter jackets for wholesale buyers across all youth & kids segments with export-grade thermal fabrics.",
              },
              {
                qAr: "كم قطعة تحتوي السارية الواحدة وما هي النمر المتوفرة؟",
                aAr: `كل سارية تحتوي على ${settings.defaultPiecesPerSeries || 16} قطعة موزعة بنمر كاملة حسب القسم: الولادي (3 - 4 - 5 - 6)، الوسط (7 - 8 - 9 - 10)، والمحير (11 - 12 - 13 - 14).`,
                qEn: "How many pieces are in one wholesale series?",
                aEn: `Each wholesale series contains ${settings.defaultPiecesPerSeries || 16} pieces with full numeric size runs tailored to each category.`,
              },
              {
                qAr: "هل يتوفر شحن دولي لطلبات الجملة؟",
                aAr: "نعم، نوفر تجهيزاً وتغليفاً احترافياً وشحناً سريعاً لكافة الدول العربية والأوروبية. فقط اختر موديلاتك وأرسل السلة عبر واتساب للتأكيد الفوري.",
                qEn: "Do you offer international wholesale shipping?",
                aEn: "Yes, we arrange fast worldwide cargo shipping with secure export packing directly after confirming your order on WhatsApp.",
              },
            ].map((item, idx) => (
              <details
                key={idx}
                className="group bg-white border border-neutral-200 p-5 cursor-pointer"
              >
                <summary className="font-extrabold text-sm sm:text-base text-black list-none flex items-center justify-between gap-4">
                  <span>{isAr ? item.qAr : item.qEn}</span>
                  <span className="text-xl font-light text-neutral-400 group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed mt-3 pt-3 border-t border-neutral-100">
                  {isAr ? item.aAr : item.aEn}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Floating Bag Bar on Desktop when items exist */}
      {totalSeries > 0 && (
        <div className="hidden md:block fixed bottom-6 end-6 z-30">
          <button
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-3.5 px-6 py-4 rounded-full bg-[#0a0a0a] hover:bg-neutral-800 text-white shadow-2xl border border-white/15 cursor-pointer transition hover:scale-105"
          >
            <ShoppingBag className="w-5 h-5" />
            <div className="text-start">
              <div className="text-[11px] text-white/70 font-bold">
                {totalSeries} {isAr ? "سارية" : "Series"} ({totalPieces} {isAr ? "قطعة" : "pcs"})
              </div>
              <div className="text-xs font-black tracking-wider uppercase">
                {isAr ? "إرسال الطلب عبر واتساب ←" : "SEND ORDER VIA WHATSAPP →"}
              </div>
            </div>
          </button>
        </div>
      )}

      {/* 7. Luxury Monochrome Editorial Footer */}
      <footer className="bg-[#0a0a0a] text-white border-t border-white/10 pb-16 md:pb-0">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-16 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-4">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={isAr ? settings.brandNameAr : settings.brandNameEn}
                className="h-14 max-w-[200px] object-contain"
              />
            ) : (
              <div className="text-2xl font-black tracking-[0.22em] uppercase">
                {isAr ? settings.brandNameAr : settings.brandNameEn}
              </div>
            )}
            <p className="text-xs sm:text-sm text-white/60 leading-relaxed max-w-sm">
              {isAr ? settings.taglineAr : settings.taglineEn}
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="text-xs font-extrabold tracking-[0.2em] uppercase text-white/50 mb-3">
              {isAr ? "معلومات التواصل" : "CONTACT"}
            </div>
            <div className="flex items-center gap-2.5 text-white/85">
              <Phone className="w-4 h-4 text-white/60" />
              <span dir="ltr">{settings.whatsAppNumber}</span>
            </div>
            {(settings.addressAr || settings.addressEn) && (
              <div className="flex items-center gap-2.5 text-white/85">
                <MapPin className="w-4 h-4 text-white/60 shrink-0" />
                <span>{isAr ? settings.addressAr : settings.addressEn}</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="text-xs font-extrabold tracking-[0.2em] uppercase text-white/50 mb-3">
              {isAr ? "تواصل وتابعنا" : "FOLLOW & CONNECT"}
            </div>
            <div className="flex items-center gap-3">
              {/* WhatsApp Direct Icon */}
              <a
                href={directWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={isAr ? "واتساب مباشر" : "WhatsApp"}
                aria-label="WhatsApp"
                className="w-11 h-11 rounded-full border border-white/25 hover:bg-emerald-600 hover:border-emerald-600 text-white flex items-center justify-center transition-all hover:scale-110"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M12.031 2C6.508 2 2.016 6.492 2.016 12.016c0 1.766.461 3.49 1.338 5.008L2 22l5.109-1.34a9.97 9.97 0 0 0 4.922 1.298h.004c5.523 0 10.015-4.492 10.015-10.015C22.05 6.492 17.554 2 12.031 2zm5.826 14.156c-.246.691-1.434 1.32-1.988 1.402-.512.078-1.176.109-1.898-.121-.438-.14-.998-.324-1.715-.633-3.016-1.301-4.984-4.355-5.133-4.555-.148-.199-1.223-1.629-1.223-3.105 0-1.477.773-2.203 1.047-2.504.273-.301.598-.375.797-.375.199 0 .398.004.574.012.184.008.43-.07.672.512.246.598.844 2.063.918 2.211.074.148.125.324.023.523-.098.199-.148.324-.297.5-.148.176-.313.391-.449.523-.148.148-.305.309-.133.605.176.301.777 1.281 1.668 2.074 1.148 1.023 2.113 1.34 2.414 1.488.301.148.477.125.652-.074.176-.199.75-.875.949-1.176.199-.301.398-.25.672-.148.273.102 1.746.824 2.047.973.301.148.5.223.574.348.074.125.074.723-.172 1.414z" />
                </svg>
              </a>

              {/* WhatsApp Channel Icon */}
              {settings.whatsAppChannelUrl && (
                <a
                  href={settings.whatsAppChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={isAr ? "قناة الواتساب" : "WhatsApp Channel"}
                  aria-label="WhatsApp Channel"
                  className="w-11 h-11 rounded-full border border-white/25 hover:bg-emerald-500 hover:border-emerald-500 text-white flex items-center justify-center transition-all hover:scale-110"
                >
                  <svg className="w-5 h-5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                  </svg>
                </a>
              )}

              {/* Instagram Icon */}
              {settings.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Instagram"
                  aria-label="Instagram"
                  className="w-11 h-11 rounded-full border border-white/25 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-pink-600 hover:to-purple-600 hover:border-transparent text-white flex items-center justify-center transition-all hover:scale-110"
                >
                  <svg className="w-5 h-5 fill-none stroke-current" strokeWidth="1.9" viewBox="0 0 24 24">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
              )}

              {/* Facebook Icon */}
              {settings.facebookUrl && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Facebook"
                  aria-label="Facebook"
                  className="w-11 h-11 rounded-full border border-white/25 hover:bg-blue-600 hover:border-blue-600 text-white flex items-center justify-center transition-all hover:scale-110"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                  </svg>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 py-5 text-center text-[11px] tracking-widest uppercase text-white/40">
          © {new Date().getFullYear()} {settings.brandNameAr} ({settings.brandNameEn}).{" "}
          {isAr ? "جميع الحقوق محفوظة" : "ALL RIGHTS RESERVED"}.
        </div>
      </footer>

      {/* App-Style Mobile Bottom Navigation */}
      <MobileBottomNav
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategoryCard}
      />
    </div>
  );
}
