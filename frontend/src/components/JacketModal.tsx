"use client";

import React, { useState, useEffect } from "react";
import { X, ShoppingBag, MessageCircle, Plus, Minus, Layers, Ruler, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Jacket } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { trackEvent } from "@/lib/api";
import ProgressiveImage from "@/components/ProgressiveImage";
import { getOptimizedImageUrl } from "@/lib/imageOptimizer";

interface Props {
  jacket: Jacket | null;
  onClose: () => void;
}

export default function JacketModal({ jacket, onClose }: Props) {
  const { lang, settings, addToCart, setCartOpen } = useStore();
  const isAr = lang === "ar";
  const [activeImg, setActiveImg] = useState(0);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [seriesCount, setSeriesCount] = useState(1);

  useEffect(() => {
    if (jacket) {
      setActiveImg(0);
      setSelectedColorIdx(0);
      setSeriesCount(1);
      trackEvent("JacketView", jacket.id, `/jacket/${jacket.modelCode}`);
    }
  }, [jacket]);

  if (!jacket) return null;

  const totalPieces = seriesCount * jacket.piecesPerSeries;
  const cleanPhone = settings.whatsAppNumber.replace(/\D/g, "");
  const directMsg = isAr
    ? `السلام عليكم ${settings.brandNameAr}، أرغب بالطلب المباشر:\n• رقم الموديل: [${jacket.modelCode}] — ${jacket.nameAr}\n• العدد: ${seriesCount} سارية (${totalPieces} قطعة — السارية تشمل جميع الألوان)`
    : `Hello ${settings.brandNameEn}, direct wholesale inquiry:\n• Model: [${jacket.modelCode}] — ${jacket.nameEn}\n• Qty: ${seriesCount} Series (${totalPieces} pcs — full color assortment)`;

  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(directMsg)}`;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl grid grid-cols-1 md:grid-cols-2 relative"
        >
          <button
            onClick={onClose}
            className="absolute top-4 end-4 z-10 w-10 h-10 rounded-full bg-black text-white hover:bg-neutral-800 flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Left: High-res Editorial Gallery */}
          <div className="bg-[#f5f4f0] p-4 sm:p-6 flex flex-col gap-3">
            <div className="aspect-[3/4] overflow-hidden bg-neutral-200">
              <ProgressiveImage
                key={jacket.images?.[activeImg] || jacket.images?.[0]}
                src={jacket.images?.[activeImg] || jacket.images?.[0] || "https://via.placeholder.com/600"}
                alt={jacket.nameEn}
                width={1100}
                priority
              />
            </div>
            {jacket.images && jacket.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {jacket.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`w-16 h-20 overflow-hidden border-2 shrink-0 cursor-pointer transition ${
                      activeImg === i ? "border-black" : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img src={getOptimizedImageUrl(img, 180)} alt="" loading="lazy" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Editorial Details */}
          <div className="p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="bg-black text-white text-[11px] font-extrabold tracking-[0.16em] uppercase px-3 py-1">
                  {jacket.modelCode}
                </span>
                <span className="bg-[#f5f4f0] text-neutral-800 text-[11px] font-bold px-3 py-1">
                  {isAr ? jacket.categoryNameAr : jacket.categoryNameEn}
                </span>
                <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-widest">
                  {jacket.season}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-black leading-tight">
                {isAr ? jacket.nameAr : jacket.nameEn}
              </h2>

              <p className="text-sm text-neutral-600 leading-relaxed">
                {isAr ? jacket.descriptionAr : jacket.descriptionEn}
              </p>

              {/* Specs */}
              <div className="grid grid-cols-1 gap-2.5 bg-[#f5f4f0] p-4 text-xs">
                <div className="flex items-center gap-2.5 text-neutral-800">
                  <Layers className="w-4 h-4 text-black shrink-0" />
                  <span className="font-bold">{isAr ? "نظام السارية:" : "Series Pack:"}</span>
                  <span>
                    {isAr
                      ? `كل سارية تحتوي على ${jacket.piecesPerSeries} قطعة`
                      : `${jacket.piecesPerSeries} pieces per series`}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-neutral-800">
                  <Ruler className="w-4 h-4 text-black shrink-0" />
                  <span className="font-bold">{isAr ? "المقاسات:" : "Sizes:"}</span>
                  <span>{jacket.sizesRange}</span>
                </div>
                {(jacket.fabricAr || jacket.fabricEn) && (
                  <div className="flex items-center gap-2.5 text-neutral-800">
                    <ShieldCheck className="w-4 h-4 text-black shrink-0" />
                    <span className="font-bold">{isAr ? "الخامة:" : "Fabric:"}</span>
                    <span>{isAr ? jacket.fabricAr : jacket.fabricEn}</span>
                  </div>
                )}
              </div>

              {/* Colors Preview (Full Series Assortment) */}
              {jacket.colors && jacket.colors.length > 0 && (
                <div>
                  <div className="text-xs font-bold text-neutral-800 mb-2.5">
                    {isAr
                      ? `ألوان السارية (${jacket.colors.length} ألوان مشمولة بالسارية — اضغط للمعاينة):`
                      : `Colors Included in Series (${jacket.colors.length} colors — click to preview):`}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {jacket.colors.map((c, idx) => (
                      <button
                        key={c.hex + idx}
                        type="button"
                        onClick={() => {
                          setSelectedColorIdx(idx);
                          if (c.imageUrl && jacket.images) {
                            const imgIdx = jacket.images.indexOf(c.imageUrl);
                            if (imgIdx >= 0) setActiveImg(imgIdx);
                          }
                        }}
                        className={`flex items-center gap-2 px-3 py-1.5 border text-xs font-bold transition cursor-pointer ${
                          selectedColorIdx === idx
                            ? "border-black bg-black text-white"
                            : "border-neutral-300 hover:border-black text-neutral-800"
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/50"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{isAr ? c.nameAr : c.nameEn}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Pricing (Piece only) + Quantity + CTA */}
            <div className="space-y-4 pt-5 border-t border-neutral-200">
              <div className="flex items-center justify-between gap-4">
                {settings.showPricesPublicly && jacket.showPrice ? (
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-neutral-400 font-bold">
                      {isAr ? "سعر القطعة بالجملة" : "WHOLESALE / PIECE"}
                    </div>
                    <div className="text-3xl font-black text-black">
                      {settings.currencySymbol}
                      {jacket.finalPricePerPiece.toFixed(2)}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm font-bold text-neutral-800">
                    {isAr ? "تواصل لمعرفة سعر الجملة" : "Contact for wholesale price"}
                  </div>
                )}

                <div className="flex items-center border border-neutral-300 h-12">
                  <button
                    onClick={() => setSeriesCount((c) => Math.max(1, c - 1))}
                    className="w-10 h-full flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="px-4 text-center">
                    <div className="text-sm font-black leading-none">{seriesCount}</div>
                    <div className="text-[10px] text-neutral-500 mt-0.5">{isAr ? "سارية" : "SERIES"}</div>
                  </div>
                  <button
                    onClick={() => setSeriesCount((c) => c + 1)}
                    className="w-10 h-full flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-[#f5f4f0] px-4 py-2.5 text-xs font-bold text-neutral-800 text-center">
                {isAr
                  ? `الكمية المختارة: ${seriesCount} سارية × ${jacket.piecesPerSeries} = ${totalPieces} قطعة`
                  : `Selected Quantity: ${seriesCount} Series × ${jacket.piecesPerSeries} = ${totalPieces} pieces`}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={() => {
                    addToCart(jacket, seriesCount);
                    onClose();
                    setCartOpen(true);
                  }}
                  className="py-4 px-4 bg-[#0a0a0a] hover:bg-neutral-800 text-white font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {isAr ? "أضف لسلة الجملة" : "ADD TO BAG"}
                </button>

                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("WhatsAppClick", jacket.id, `/modal/${jacket.modelCode}`)}
                  className="py-4 px-4 border border-black hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-black font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  {isAr ? "تواصل مباشر واتساب" : "DIRECT WHATSAPP"}
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
