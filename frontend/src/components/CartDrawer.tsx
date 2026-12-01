"use client";

import React, { useState } from "react";
import {
  X,
  Trash2,
  Plus,
  Minus,
  MessageCircle,
  CheckCircle2,
  Copy,
  Tag,
  Package,
  Send,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore } from "@/context/StoreContext";
import { apiFetch, trackEvent } from "@/lib/api";

interface OrderResponse {
  id: number;
  orderNumber: string;
  totalSeries: number;
  totalPieces: number;
  totalAmount: number;
  whatsAppMessageText: string;
  whatsAppUrl: string;
}

export default function CartDrawer() {
  const {
    lang,
    cart,
    cartOpen,
    setCartOpen,
    updateCartSeries,
    removeFromCart,
    clearCart,
    totalSeries,
    totalPieces,
    subtotalAmount,
    showToast,
  } = useStore();

  const isAr = lang === "ar";
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [notes, setNotes] = useState("");

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<OrderResponse | null>(null);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponMsg(null);
    try {
      const res = await apiFetch<{ valid: boolean; code: string; titleAr: string; titleEn: string }>(
        `/api/coupons/validate?code=${encodeURIComponent(couponCode.trim())}&totalSeries=${totalSeries}&subtotal=${subtotalAmount}`
      );
      setAppliedCoupon(res.code);
      setCouponMsg(isAr ? `تم تطبيق الكود: ${res.titleAr}` : `Applied: ${res.titleEn}`);
    } catch (err: unknown) {
      setAppliedCoupon(null);
      setCouponMsg(err instanceof Error ? err.message : "Invalid coupon");
    }
  };

  const handleSubmitAndWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!customerName.trim() || !customerPhone.trim()) {
      setError(isAr ? "يرجى إدخال الاسم ورقم الهاتف للتواصل" : "Please enter your name and phone number");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<OrderResponse>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          customerName,
          customerPhone,
          companyName,
          customerCity,
          customerCountry: "",
          notes,
          couponCode: appliedCoupon,
          source: "CartWhatsApp",
          lang,
          items: cart.map((item) => ({
            jacketId: item.jacket.id,
            selectedColor: item.selectedColor,
            seriesCount: item.seriesCount,
          })),
        }),
      });

      trackEvent("WhatsAppClick", undefined, "/cart-checkout");
      setCompletedOrder(res);
      clearCart();
      window.open(res.whatsAppUrl, "_blank", "noopener,noreferrer");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error submitting order");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = () => {
    if (!completedOrder) return;
    navigator.clipboard.writeText(completedOrder.whatsAppMessageText);
    showToast(isAr ? "تم نسخ تفاصيل الطلب!" : "Order message copied!");
  };

  const handleClose = () => {
    setCompletedOrder(null);
    setCartOpen(false);
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
        >
          <motion.div
            initial={{ x: isAr ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: isAr ? "-100%" : "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#0a0a0a] text-white px-6 py-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-black tracking-wider uppercase flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  {isAr ? "سلة طلبات الجملة" : "WHOLESALE BAG"}
                </h2>
                <p className="text-[11px] text-white/60 mt-0.5">
                  {isAr
                    ? "كل سارية تحتوي على 16 قطعة تشمل جميع الألوان"
                    : "Each series includes 16 pcs across all colors"}
                </p>
              </div>
              <button
                onClick={handleClose}
                className="p-2 hover:bg-white/10 text-white cursor-pointer transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {completedOrder ? (
                <div className="space-y-4 py-4">
                  <div className="bg-[#f5f4f0] border border-neutral-200 p-6 text-center space-y-2">
                    <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                    <h3 className="text-lg font-black text-black">
                      {isAr ? "تم تجهيز طلبك وإرساله للواتساب!" : "Order Ready for WhatsApp!"}
                    </h3>
                    <p className="text-xs font-bold text-neutral-500">
                      {isAr ? `رقم الطلب: ${completedOrder.orderNumber}` : `Order No: ${completedOrder.orderNumber}`}
                    </p>
                  </div>

                  <div className="bg-[#f5f4f0] p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-neutral-500">
                        {isAr ? "نص الرسالة المرتبة:" : "Structured WhatsApp Message:"}
                      </span>
                      <button
                        onClick={handleCopyMessage}
                        className="text-xs flex items-center gap-1 text-black hover:underline font-bold cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {isAr ? "نسخ النص" : "Copy"}
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap text-xs text-neutral-800 font-sans leading-relaxed bg-white p-3.5 border border-neutral-200 max-h-60 overflow-y-auto">
                      {completedOrder.whatsAppMessageText}
                    </pre>
                  </div>

                  <a
                    href={completedOrder.whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-4 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {isAr ? "فتح واتساب وإرسال الطلب الآن" : "OPEN WHATSAPP & SEND"}
                  </a>

                  <button
                    onClick={handleClose}
                    className="w-full py-3 bg-neutral-100 hover:bg-neutral-200 text-black font-bold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    {isAr ? "العودة للتشكيلة" : "BACK TO COLLECTION"}
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-20 space-y-3">
                  <div className="w-16 h-16 rounded-full bg-[#f5f4f0] flex items-center justify-center mx-auto text-neutral-400">
                    <Package className="w-7 h-7" />
                  </div>
                  <p className="font-extrabold text-black text-base">
                    {isAr ? "سلة الجملة فارغة حالياً" : "Your wholesale bag is empty"}
                  </p>
                  <p className="text-xs text-neutral-500 max-w-xs mx-auto leading-relaxed">
                    {isAr
                      ? "تصفح الموديلات وأضف عدد الساريات المطلوب، ثم أرسل القائمة كاملة عبر واتساب بضغطة واحدة."
                      : "Select your winter models and series quantities, then send the complete manifest via WhatsApp."}
                  </p>
                </div>
              ) : (
                <>
                  {/* Items */}
                  <div className="space-y-3">
                    {cart.map((item) => {
                      const pieces = item.seriesCount * (item.jacket.piecesPerSeries || 16);
                      return (
                        <div
                          key={`${item.jacket.id}-${item.selectedColor}`}
                          className="flex gap-3.5 p-3 border border-neutral-200 bg-[#fafaf8]"
                        >
                          <img
                            src={item.jacket.images?.[0] || "https://via.placeholder.com/100"}
                            alt={item.jacket.nameEn}
                            className="w-20 h-26 object-cover shrink-0 bg-neutral-200"
                          />
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="inline-block text-[10px] font-extrabold tracking-widest bg-black text-white px-2 py-0.5">
                                  {item.jacket.modelCode}
                                </span>
                                <h4 className="font-bold text-sm text-black mt-1 truncate">
                                  {isAr ? item.jacket.nameAr : item.jacket.nameEn}
                                </h4>
                                <p className="text-[11px] text-neutral-500">
                                  {isAr ? "السارية تشمل جميع الألوان" : "Full color assortment"}
                                </p>
                              </div>
                              <button
                                onClick={() => removeFromCart(item.jacket.id, item.selectedColor)}
                                className="text-neutral-400 hover:text-black p-1 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2">
                              <div className="flex items-center border border-neutral-300 bg-white h-8">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCartSeries(item.jacket.id, item.selectedColor, item.seriesCount - 1)
                                  }
                                  className="w-7 h-full flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-2.5 text-xs font-extrabold">
                                  {item.seriesCount} {isAr ? "سارية" : "S"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCartSeries(item.jacket.id, item.selectedColor, item.seriesCount + 1)
                                  }
                                  className="w-7 h-full flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              <div className="text-xs font-black text-black">
                                {pieces} {isAr ? "قطعة" : "pcs"}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Promo Code */}
                  <div className="p-3.5 bg-[#f5f4f0] space-y-2">
                    <label className="text-[11px] font-bold text-neutral-700 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" />
                      {isAr ? "هل لديك كود خصم؟" : "Have a promo code?"}
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder={isAr ? "أدخل الكود..." : "Enter code..."}
                        className="flex-1 px-3 py-2 text-xs border border-neutral-300 bg-white focus:outline-none focus:border-black"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 bg-black text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        {isAr ? "تطبيق" : "APPLY"}
                      </button>
                    </div>
                    {couponMsg && (
                      <p className={`text-xs font-bold ${appliedCoupon ? "text-emerald-700" : "text-rose-600"}`}>
                        {couponMsg}
                      </p>
                    )}
                  </div>

                  {/* Summary (Series & Pieces only) */}
                  <div className="p-4 bg-[#0a0a0a] text-white space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/60">{isAr ? "إجمالي الساريات:" : "Total Series:"}</span>
                      <span className="font-black">
                        {totalSeries} {isAr ? "سارية" : "Series"} ({totalPieces} {isAr ? "قطعة" : "pcs"})
                      </span>
                    </div>
                    {appliedCoupon && (
                      <div className="flex justify-between text-emerald-400 text-xs">
                        <span>{isAr ? "كود الخصم:" : "Promo Code:"}</span>
                        <span className="font-bold">{appliedCoupon}</span>
                      </div>
                    )}
                    <div className="text-[11px] text-white/50 pt-2 border-t border-white/10">
                      {isAr
                        ? "يتم تأكيد السعر النهائي وتفاصيل الشحن معك مباشرة عبر واتساب"
                        : "Final wholesale pricing & shipping are confirmed directly via WhatsApp"}
                    </div>
                  </div>

                  {/* Customer Details Form */}
                  <form onSubmit={handleSubmitAndWhatsApp} className="space-y-3 pt-1">
                    <h3 className="font-black text-xs uppercase tracking-wider text-black">
                      {isAr ? "بياناتك لإرسال الطلب عبر واتساب:" : "YOUR DETAILS FOR WHATSAPP ORDER:"}
                    </h3>

                    {error && (
                      <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                        {error}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={isAr ? "الاسم الكامل *" : "Full Name *"}
                        className="px-3.5 py-2.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                      />
                      <input
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder={isAr ? "رقم الواتساب *" : "WhatsApp Number *"}
                        className="px-3.5 py-2.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                      />
                      <input
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder={isAr ? "اسم المحل / الشركة" : "Shop / Company"}
                        className="px-3.5 py-2.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                      />
                      <input
                        value={customerCity}
                        onChange={(e) => setCustomerCity(e.target.value)}
                        placeholder={isAr ? "المدينة / الدولة" : "City / Country"}
                        className="px-3.5 py-2.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={isAr ? "ملاحظات حول الشحن أو الطلب..." : "Shipping or order notes..."}
                      className="w-full px-3.5 py-2.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                    />

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-4 px-4 bg-[#0a0a0a] hover:bg-neutral-800 disabled:opacity-60 text-white font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      {submitting
                        ? isAr
                          ? "جاري تجهيز الطلب..."
                          : "PREPARING ORDER..."
                        : isAr
                        ? "إرسال كل الموديلات عبر واتساب"
                        : "SEND ALL MODELS VIA WHATSAPP"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
