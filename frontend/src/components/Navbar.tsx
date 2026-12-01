"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, Globe, MessageCircle, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/context/StoreContext";
import { trackEvent } from "@/lib/api";

export default function Navbar() {
  const { lang, toggleLang, settings, totalSeries, totalPieces, setCartOpen } = useStore();
  const isAr = lang === "ar";
  const router = useRouter();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Secret admin access: 5 rapid clicks on the brand logo OR Ctrl+Shift+A
  const clickCountRef = useRef(0);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        router.push("/admin");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const handleLogoClick = () => {
    clickCountRef.current += 1;
    if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
    if (clickCountRef.current >= 5) {
      clickCountRef.current = 0;
      router.push("/admin");
      return;
    }
    clickTimerRef.current = setTimeout(() => {
      clickCountRef.current = 0;
    }, 2500);
  };

  const cleanPhone = settings.whatsAppNumber.replace(/\D/g, "");
  const directWaUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    isAr
      ? `السلام عليكم ${settings.brandNameAr}، أرغب بالاستفسار عن موديلات الجاكيتات الشتوية بالجملة.`
      : `Hello ${settings.brandNameEn}, I would like to inquire about your wholesale winter jackets.`
  )}`;

  const navLinks = [
    { href: "#catalog", labelAr: "التشكيلة", labelEn: "COLLECTION" },
    { href: "#categories", labelAr: "الأقسام", labelEn: "CATEGORIES" },
    { href: "#trending", labelAr: "الأكثر طلباً", labelEn: "TRENDING" },
    { href: "#how-it-works", labelAr: "طريقة الطلب", labelEn: "WHOLESALE" },
  ];

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-40 transition-all duration-500">
        {/* Subtle Editorial Announcement Strip */}
        {settings.showAnnouncement && (
          <div className="bg-[#0a0a0a] text-white/90 text-[11px] sm:text-xs font-medium tracking-wide py-2 px-4 text-center border-b border-white/10">
            {isAr ? settings.announcementAr : settings.announcementEn}
          </div>
        )}

        {/* Main Luxury Glassmorphic Bar */}
        <div
          className={`transition-all duration-500 ${
            scrolled
              ? "bg-white/95 backdrop-blur-xl text-[#0a0a0a] border-b border-neutral-200/80 shadow-sm"
              : "bg-gradient-to-b from-black/75 via-black/40 to-transparent text-white"
          }`}
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 h-20 sm:h-24 grid grid-cols-3 items-center">
            {/* Start: Navigation Links / Mobile Trigger */}
            <div className="flex items-center gap-6">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ms-2 hover:opacity-70 transition cursor-pointer"
                aria-label="Menu"
              >
                <Menu className="w-6 h-6" />
              </button>

              <nav className="hidden lg:flex items-center gap-7">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className={`text-xs font-bold tracking-wider uppercase relative py-1 after:content-[''] after:absolute after:bottom-0 after:start-0 after:w-0 after:h-[1.5px] after:transition-all after:duration-300 hover:after:w-full ${
                      scrolled ? "after:bg-black text-neutral-800 hover:text-black" : "after:bg-white text-white/90 hover:text-white"
                    }`}
                  >
                    {isAr ? link.labelAr : link.labelEn}
                  </a>
                ))}
              </nav>
            </div>

            {/* Center: Prominent Luxury Brand Logo */}
            <div className="flex justify-center">
              <Link
                href="/"
                onClick={handleLogoClick}
                className="flex flex-col items-center justify-center group select-none"
              >
                {settings.logoUrl || settings.logoDarkUrl ? (
                  <div className="flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                    <img
                      src={
                        scrolled
                          ? settings.logoDarkUrl || settings.logoUrl
                          : settings.logoUrl || settings.logoDarkUrl
                      }
                      alt={isAr ? settings.brandNameAr : settings.brandNameEn}
                      className="h-14 sm:h-16 md:h-18 max-w-[200px] sm:max-w-[240px] object-contain transition-opacity duration-300"
                    />
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="font-black text-2xl sm:text-3xl tracking-[0.22em] uppercase leading-none">
                      {isAr ? settings.brandNameAr : settings.brandNameEn}
                    </div>
                    <div
                      className={`text-[10px] tracking-[0.35em] uppercase mt-1 font-semibold ${
                        scrolled ? "text-neutral-500" : "text-white/70"
                      }`}
                    >
                      {isAr ? "للألبسة الشتوية • جملة" : "WINTER OUTERWEAR"}
                    </div>
                  </div>
                )}
              </Link>
            </div>

            {/* End: Actions */}
            <div className="flex items-center justify-end gap-2 sm:gap-3">
              {/* Language Switcher */}
              <button
                onClick={toggleLang}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold tracking-wider transition cursor-pointer border ${
                  scrolled
                    ? "border-neutral-300 text-neutral-800 hover:bg-neutral-100"
                    : "border-white/25 text-white hover:bg-white/10"
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{isAr ? "EN" : "عربي"}</span>
              </button>

              {/* Direct WhatsApp */}
              <a
                href={directWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent("WhatsAppClick", undefined, "/navbar")}
                className={`hidden md:flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition border ${
                  scrolled
                    ? "border-neutral-300 text-neutral-900 hover:bg-black hover:text-white hover:border-black"
                    : "border-white/30 text-white hover:bg-white hover:text-black"
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isAr ? "واتساب" : "WHATSAPP"}</span>
              </a>

              {/* Wholesale Bag Button */}
              <button
                onClick={() => setCartOpen(true)}
                className={`relative flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-extrabold tracking-wide transition cursor-pointer ${
                  scrolled
                    ? "bg-[#0a0a0a] text-white hover:bg-neutral-800"
                    : "bg-white text-[#0a0a0a] hover:bg-neutral-200"
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">{isAr ? "السلة" : "BAG"}</span>
                {totalSeries > 0 && (
                  <motion.span
                    key={totalSeries}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    className={`text-[11px] font-black px-2 py-0.5 rounded-full ${
                      scrolled ? "bg-white text-black" : "bg-black text-white"
                    }`}
                  >
                    {totalSeries} ({totalPieces})
                  </motion.span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Editorial Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ x: isAr ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: isAr ? "100%" : "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="w-80 max-w-[85vw] h-full bg-[#0a0a0a] text-white p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-white/10">
                  {settings.logoUrl ? (
                    <img src={settings.logoUrl} alt="" className="h-12 max-w-[160px] object-contain" />
                  ) : (
                    <span className="font-black text-xl tracking-[0.2em]">
                      {isAr ? settings.brandNameAr : settings.brandNameEn}
                    </span>
                  )}
                  <button onClick={() => setMobileMenuOpen(false)} className="p-2 text-white/70 hover:text-white">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <nav className="mt-8 flex flex-col gap-5">
                  {navLinks.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-lg font-bold tracking-wide text-white/90 hover:text-white transition"
                    >
                      {isAr ? link.labelAr : link.labelEn}
                    </a>
                  ))}
                </nav>
              </div>

              <a
                href={directWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 rounded-full bg-white text-black font-extrabold text-sm flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                {isAr ? "تواصل مباشر عبر واتساب" : "Direct WhatsApp"}
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
