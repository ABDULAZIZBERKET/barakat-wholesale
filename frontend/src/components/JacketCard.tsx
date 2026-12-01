"use client";

import React, { useState, useEffect, useRef } from "react";
import { ShoppingBag, MessageCircle, Plus, Minus, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { Jacket } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { trackEvent } from "@/lib/api";
import ProgressiveImage from "@/components/ProgressiveImage";

interface Props {
  jacket: Jacket;
  onOpenDetail: (jacket: Jacket) => void;
}

export default function JacketCard({ jacket, onOpenDetail }: Props) {
  const { lang, settings, addToCart } = useStore();
  const isAr = lang === "ar";
  const [seriesCount, setSeriesCount] = useState(1);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [manualColorLocked, setManualColorLocked] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(false);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const cardRef = useRef<HTMLElement>(null);

  const allImages =
    jacket.images && jacket.images.length > 0
      ? jacket.images
      : ["https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85"];

  const hasMultipleImages = allImages.length > 1;

  // Detect visibility for smooth mobile auto-slideshow
  useEffect(() => {
    const el = cardRef.current;
    if (!el || !hasMultipleImages) return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.45 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMultipleImages]);

  // Auto-cycle images smoothly on desktop hover OR on mobile when in viewport
  useEffect(() => {
    if (!hasMultipleImages || manualColorLocked) return;

    const isTouchDevice =
      typeof window !== "undefined" &&
      (window.matchMedia("(hover: none)").matches || window.innerWidth < 768);

    const shouldCycle = hovered || (isTouchDevice && inView);
    if (!shouldCycle) return;

    const intervalMs = hovered ? 1600 : 3000;
    const timer = setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % allImages.length);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [hovered, inView, hasMultipleImages, allImages.length, manualColorLocked]);

  const activeColor = jacket.colors?.[selectedColorIdx];
  const colorLabel = activeColor
    ? isAr
      ? activeColor.nameAr
      : activeColor.nameEn
    : "";

  const cleanPhone = settings.whatsAppNumber.replace(/\D/g, "");
  const directModelMsg = isAr
    ? `السلام عليكم ${settings.brandNameAr}، أرغب بطلب/الاستفسار عن:\n• رقم الموديل: [${jacket.modelCode}] — ${jacket.nameAr}\n• الكمية: ${seriesCount} سارية (${seriesCount * jacket.piecesPerSeries} قطعة — السارية تشمل جميع الألوان)`
    : `Hello ${settings.brandNameEn}, I would like to inquire about:\n• Model: [${jacket.modelCode}] — ${jacket.nameEn}\n• Quantity: ${seriesCount} Series (${seriesCount * jacket.piecesPerSeries} pcs — full color assortment)`;

  const directWaUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(directModelMsg)}`;

  const handleOpen = () => {
    trackEvent("JacketClick", jacket.id, `/jacket/${jacket.modelCode}`);
    onOpenDetail(jacket);
  };

  const handleSelectColor = (idx: number) => {
    setSelectedColorIdx(idx);
    setManualColorLocked(true);
    const col = jacket.colors?.[idx];
    if (col?.imageUrl) {
      const foundIdx = allImages.indexOf(col.imageUrl);
      if (foundIdx >= 0) setActiveSlideIdx(foundIdx);
    }
  };

  return (
    <motion.article
      ref={cardRef}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      onMouseEnter={() => {
        setManualColorLocked(false);
        setHovered(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
      }}
      className="group flex flex-col bg-white"
    >
      {/* Editorial 3:4 Image Canvas with Smooth Multi-Photo Crossfade */}
      <div
        onClick={handleOpen}
        className="relative aspect-[3/4] w-full bg-[#f5f4f0] overflow-hidden cursor-pointer"
      >
        {allImages.map((imgUrl, i) => (
          <div
            key={imgUrl + i}
            className={`absolute inset-0 w-full h-full transition-all duration-700 ease-out ${
              i === activeSlideIdx
                ? hovered
                  ? "opacity-100 scale-105"
                  : "opacity-100 scale-100"
                : "opacity-0 scale-100 pointer-events-none"
            }`}
          >
            <ProgressiveImage
              src={imgUrl}
              alt={isAr ? jacket.nameAr : jacket.nameEn}
              width={650}
            />
          </div>
        ))}

        {/* Minimalist Top Badges */}
        <div className="absolute top-3.5 start-3.5 flex flex-col gap-1.5 z-10">
          <span className="bg-black/85 backdrop-blur-md text-white text-[10px] font-extrabold tracking-[0.16em] uppercase px-2.5 py-1">
            {jacket.modelCode}
          </span>
          {jacket.discountPercent > 0 && (
            <span className="bg-white text-black text-[10px] font-black tracking-wider px-2.5 py-0.5">
              -{jacket.discountPercent}%
            </span>
          )}
        </div>

        <div className="absolute top-3.5 end-3.5 z-10">
          {jacket.isFeatured ? (
            <span className="bg-white/90 backdrop-blur-md text-black text-[10px] font-extrabold tracking-[0.15em] uppercase px-2.5 py-1">
              {isAr ? "الأكثر طلباً" : "BESTSELLER"}
            </span>
          ) : jacket.isNewArrival ? (
            <span className="bg-white/90 backdrop-blur-md text-black text-[10px] font-extrabold tracking-[0.15em] uppercase px-2.5 py-1">
              {isAr ? "جديد" : "NEW"}
            </span>
          ) : null}
        </div>

        {/* Multi-Photo Progress Indicator Bars */}
        {hasMultipleImages && (
          <div className="absolute bottom-0 inset-x-0 z-20 flex gap-1 p-2 bg-gradient-to-t from-black/40 to-transparent">
            {allImages.map((_, i) => (
              <span
                key={i}
                className={`h-[3px] flex-1 rounded-full transition-all duration-500 ${
                  i === activeSlideIdx ? "bg-white" : "bg-white/35"
                }`}
              />
            ))}
          </div>
        )}

        {/* Floating Quick View Overlay on Hover */}
        <div className="absolute inset-x-3 bottom-4 z-10 flex items-center justify-between opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
          <span className="bg-black/80 backdrop-blur-md text-white text-[10px] font-bold tracking-wider uppercase px-3 py-1.5">
            {isAr ? `السارية = ${jacket.piecesPerSeries} قطعة` : `1 SERIES = ${jacket.piecesPerSeries} PCS`}
          </span>
          <span className="bg-white text-black text-[10px] font-extrabold tracking-wider uppercase px-3 py-1.5 flex items-center gap-1 shadow-lg">
            {isAr ? "معاينة" : "QUICK VIEW"}
            <ArrowUpRight className="w-3 h-3" />
          </span>
        </div>
      </div>

      {/* Editorial Info Block */}
      <div className="pt-4 pb-2 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-neutral-400">
              {isAr ? jacket.categoryNameAr : jacket.categoryNameEn}
            </span>
            <span className="text-[10px] font-semibold text-neutral-500" dir="ltr">
              {jacket.sizesRange}
            </span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <h3
              onClick={handleOpen}
              className="font-bold text-neutral-950 text-sm sm:text-[15px] leading-snug line-clamp-1 cursor-pointer hover:underline underline-offset-4"
            >
              {isAr ? jacket.nameAr : jacket.nameEn}
            </h3>

            {settings.showPricesPublicly && jacket.showPrice && (
              <div className="shrink-0 text-end">
                <span className="text-sm font-black text-black">
                  {settings.currencySymbol}
                  {jacket.finalPricePerPiece.toFixed(2)}
                </span>
                <span className="text-[10px] text-neutral-400 ms-0.5">
                  /{isAr ? "قطعة" : "pc"}
                </span>
              </div>
            )}
          </div>

          {/* Color Preview Dots */}
          {jacket.colors && jacket.colors.length > 0 && (
            <div className="pt-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {jacket.colors.map((c, idx) => (
                  <button
                    key={c.hex + idx}
                    type="button"
                    onClick={() => handleSelectColor(idx)}
                    title={isAr ? `معاينة: ${c.nameAr}` : `Preview: ${c.nameEn}`}
                    className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                      selectedColorIdx === idx && manualColorLocked
                        ? "border-black scale-125 ring-1 ring-black ring-offset-1"
                        : "border-neutral-300 hover:scale-110"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
                {colorLabel && (
                  <span className="text-[11px] text-neutral-500 ms-1">{colorLabel}</span>
                )}
              </div>
              <span className="text-[10px] font-semibold text-neutral-500">
                {isAr ? `شامل ${jacket.colors.length} ألوان` : `All ${jacket.colors.length} colors`}
              </span>
            </div>
          )}
        </div>

        {/* Clean Monochrome Action Bar */}
        <div className="pt-2 border-t border-neutral-100 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <div className="flex items-center border border-neutral-300 bg-white h-10">
              <button
                type="button"
                onClick={() => setSeriesCount((c) => Math.max(1, c - 1))}
                className="w-8 h-full flex items-center justify-center hover:bg-neutral-100 transition cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="px-2 text-xs font-extrabold min-w-[44px] text-center">
                {seriesCount} {isAr ? "س" : "S"}
              </span>
              <button
                type="button"
                onClick={() => setSeriesCount((c) => c + 1)}
                className="w-8 h-full flex items-center justify-center hover:bg-neutral-100 transition cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => addToCart(jacket, seriesCount)}
              className="flex-1 h-10 px-3 bg-[#0a0a0a] hover:bg-neutral-800 text-white font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isAr ? "أضف للسلة" : "ADD TO BAG"}</span>
            </button>

            <a
              href={directWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("WhatsAppClick", jacket.id, `/direct/${jacket.modelCode}`)}
              title={isAr ? "تواصل مباشر عبر واتساب" : "Direct WhatsApp"}
              className="h-10 w-10 border border-neutral-300 hover:border-emerald-600 hover:bg-emerald-600 hover:text-white text-neutral-700 flex items-center justify-center transition"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
          </div>
          <div className="text-[10px] text-neutral-400 text-center tracking-wide">
            {isAr
              ? `${seriesCount} سارية = ${seriesCount * jacket.piecesPerSeries} قطعة`
              : `${seriesCount} Series = ${seriesCount * jacket.piecesPerSeries} pcs`}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
