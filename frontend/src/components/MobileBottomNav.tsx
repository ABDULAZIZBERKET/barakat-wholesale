"use client";

import React, { useState } from "react";
import { Home, LayoutGrid, ShoppingBag, MessageCircle, X, ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Category } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { trackEvent } from "@/lib/api";

interface Props {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
}

export default function MobileBottomNav({
  categories,
  selectedCategory,
  onSelectCategory,
}: Props) {
  const { lang, settings, totalSeries, setCartOpen } = useStore();
  const isAr = lang === "ar";
  const [catsSheetOpen, setCatsSheetOpen] = useState(false);

  const cleanPhone = settings.whatsAppNumber.replace(/\D/g, "");
  const directWaUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    isAr
      ? `السلام عليكم ${settings.brandNameAr}، أرغب بالتواصل بخصوص طلبات الجملة.`
      : `Hello ${settings.brandNameEn}, I would like to discuss wholesale orders.`
  )}`;

  const handlePickCategory = (slug: string) => {
    setCatsSheetOpen(false);
    onSelectCategory(slug);
  };

  return (
    <>
      {/* Fixed App-Style Mobile Bottom Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white/95 backdrop-blur-xl border-t border-neutral-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-4 h-16">
          {/* Home / Top */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex flex-col items-center justify-center gap-1 text-neutral-700 hover:text-black active:scale-95 transition cursor-pointer"
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-bold">{isAr ? "الرئيسية" : "Home"}</span>
          </button>

          {/* Categories Quick Sheet */}
          <button
            type="button"
            onClick={() => setCatsSheetOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-neutral-700 hover:text-black active:scale-95 transition cursor-pointer"
          >
            <LayoutGrid className="w-5 h-5" />
            <span className="text-[10px] font-bold">{isAr ? "الأقسام" : "Categories"}</span>
          </button>

          {/* Wholesale Cart */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex flex-col items-center justify-center gap-1 text-neutral-700 hover:text-black active:scale-95 transition cursor-pointer"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5" />
              {totalSeries > 0 && (
                <span className="absolute -top-1.5 -end-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-black text-white text-[10px] font-black flex items-center justify-center">
                  {totalSeries}
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold">{isAr ? "السلة" : "Bag"}</span>
          </button>

          {/* Direct WhatsApp */}
          <a
            href={directWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("WhatsAppClick", undefined, "/mobile-nav")}
            className="flex flex-col items-center justify-center gap-1 text-emerald-700 hover:text-emerald-600 active:scale-95 transition"
          >
            <MessageCircle className="w-5 h-5" />
            <span className="text-[10px] font-bold">{isAr ? "واتساب" : "WhatsApp"}</span>
          </a>
        </div>
      </nav>

      {/* Slide-Up Categories Quick Picker Sheet */}
      <AnimatePresence>
        {catsSheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCatsSheetOpen(false)}
            className="fixed inset-0 z-50 md:hidden bg-black/60 backdrop-blur-sm flex items-end"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-white rounded-t-3xl p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
                <div>
                  <h3 className="font-black text-base text-black">
                    {isAr ? "اختر القسم المطلوب" : "Choose Category"}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {isAr ? "انتقل مباشرة للموديلات اللي تهمك" : "Jump straight to what you need"}
                  </p>
                </div>
                <button
                  onClick={() => setCatsSheetOpen(false)}
                  className="p-2 rounded-full bg-neutral-100 text-black cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  onClick={() => handlePickCategory("all")}
                  className={`w-full px-4 py-3.5 rounded-xl text-sm font-extrabold flex items-center justify-between transition cursor-pointer ${
                    selectedCategory === "all"
                      ? "bg-black text-white"
                      : "bg-[#f5f4f0] text-black hover:bg-neutral-200"
                  }`}
                >
                  <span>{isAr ? "عرض جميع الموديلات" : "View All Models"}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>

                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => handlePickCategory(cat.slug)}
                    className={`w-full px-4 py-3.5 rounded-xl text-sm font-bold flex items-center justify-between transition cursor-pointer ${
                      selectedCategory === cat.slug
                        ? "bg-black text-white"
                        : "bg-[#f5f4f0] text-black hover:bg-neutral-200"
                    }`}
                  >
                    <div className="text-start">
                      <div>{isAr ? cat.nameAr : cat.nameEn}</div>
                      {cat.defaultSizes && (
                        <div
                          className={`text-[11px] mt-0.5 ${
                            selectedCategory === cat.slug ? "text-white/70" : "text-neutral-500"
                          }`}
                          dir="ltr"
                        >
                          {cat.defaultSizes}
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                        selectedCategory === cat.slug
                          ? "bg-white/20 text-white"
                          : "bg-white text-neutral-700"
                      }`}
                    >
                      {cat.jacketsCount}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
