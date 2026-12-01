"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { CartItem, Jacket, StoreSettings } from "@/lib/types";
import { apiFetch, trackEvent } from "@/lib/api";

export type Lang = "ar" | "en";

interface StoreContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  isRtl: boolean;
  settings: StoreSettings;
  refreshSettings: () => Promise<void>;
  cart: CartItem[];
  addToCart: (jacket: Jacket, seriesCount: number, selectedColor?: string) => void;
  updateCartSeries: (jacketId: number, selectedColor: string, seriesCount: number) => void;
  removeFromCart: (jacketId: number, selectedColor: string) => void;
  clearCart: () => void;
  totalSeries: number;
  totalPieces: number;
  subtotalAmount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const defaultSettings: StoreSettings = {
  id: 1,
  brandNameAr: "ملبوسات بركات",
  brandNameEn: "Barakat",
  logoUrl: "https://res.cloudinary.com/otnik0ec/image/upload/v1796136295/barakat-wholesale/pkdg7wcp2bocqxmdv1j1.png",
  logoDarkUrl: "https://res.cloudinary.com/otnik0ec/image/upload/v1796136296/barakat-wholesale/joqtvrsohbgs2r0usxlc.png",
  taglineAr: "تشكيلة الجاكيتات الشتوية الفاخرة للبيع بالجملة — ساريات 16 قطعة",
  taglineEn: "Luxury Wholesale Winter Jackets — 16-Piece Series",
  whatsAppNumber: "+905368546310",
  currencyCode: "USD",
  currencySymbol: "$",
  defaultPiecesPerSeries: 16,
  showPricesPublicly: true,
  showAnnouncement: true,
  announcementAr: "تشكيلة شتاء 2026 متوفرة الآن بالجملة — كل سارية 16 قطعة مع شحن سريع لجميع الدول",
  announcementEn: "Winter 2026 Wholesale Collection Live Now — 16 Pieces per Series",
  addressAr: "",
  addressEn: "",
  instagramUrl: "",
  facebookUrl: "",
  whatsAppChannelUrl: "",
  craftsmanshipImageUrl:
    "https://res.cloudinary.com/otnik0ec/image/upload/v1796136299/barakat-wholesale/m8cmtajzfkjd4oubx4jc.png",
  craftsmanshipImagesJson:
    '["https://res.cloudinary.com/otnik0ec/image/upload/v1796136299/barakat-wholesale/m8cmtajzfkjd4oubx4jc.png","https://res.cloudinary.com/otnik0ec/image/upload/v1796136302/barakat-wholesale/fvxkvytxyjllskp8tqh4.jpg"]',
  isMaintenanceMode: false,
  maintenanceMessageAr: "الموقع حالياً تحت التحديث والتطوير — سوف نعود بأقرب وقت ممكن",
  maintenanceMessageEn: "Our website is currently under maintenance — we will be back shortly",
};

const StoreContext = createContext<StoreContextType | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiFetch<StoreSettings>("/api/settings");
      setSettings(data);
      if (typeof window !== "undefined") {
        localStorage.setItem("barakat_settings_cache", JSON.stringify(data));
      }
    } catch {
      // keep cached/default settings if API is waking up
    }
  }, []);

  useEffect(() => {
    const savedSettings = localStorage.getItem("barakat_settings_cache");
    if (savedSettings) {
      try {
        setSettings((prev) => ({ ...prev, ...JSON.parse(savedSettings) }));
      } catch {}
    }
    const savedLang = localStorage.getItem("barakat_lang") as Lang | null;
    if (savedLang === "ar" || savedLang === "en") {
      setLangState(savedLang);
    }
    const savedCart = localStorage.getItem("barakat_cart");
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch {}
    }
    refreshSettings();
  }, [refreshSettings]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    localStorage.setItem("barakat_lang", lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem("barakat_cart", JSON.stringify(cart));
  }, [cart]);

  // Dynamically update browser tab favicon & title to match Brand Logo!
  useEffect(() => {
    const defaultSvgFavicon =
      "data:image/svg+xml," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b0f17"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#f59e0b" font-family="Arial,sans-serif" font-weight="900" font-size="38">B</text></svg>`
      );
    const iconHref = settings.logoDarkUrl || settings.logoUrl || defaultSvgFavicon;

    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = iconHref;

    document.title = lang === "ar" ? `${settings.brandNameAr} — جاكيتات شتوية بالجملة` : `${settings.brandNameEn} — Wholesale Winter Jackets`;
  }, [settings.logoUrl, settings.brandNameAr, settings.brandNameEn]);

  const setLang = (l: Lang) => setLangState(l);
  const toggleLang = () => setLangState((prev) => (prev === "ar" ? "en" : "ar"));

  const addToCart = (jacket: Jacket, seriesCount: number) => {
    const assortmentLabel = lang === "ar" ? "جميع ألوان السارية" : "Full Series Colors";

    setCart((prev) => {
      const existing = prev.find((i) => i.jacket.id === jacket.id);
      if (existing) {
        return prev.map((i) =>
          i.jacket.id === jacket.id
            ? { ...i, seriesCount: i.seriesCount + seriesCount }
            : i
        );
      }
      return [...prev, { jacket, selectedColor: assortmentLabel, seriesCount }];
    });

    trackEvent("AddToCart", jacket.id, "/");
    showToast(
      lang === "ar"
        ? `تمت إضافة ${seriesCount} سارية (${seriesCount * jacket.piecesPerSeries} قطعة) من ${jacket.modelCode} للسلة`
        : `Added ${seriesCount} series (${seriesCount * jacket.piecesPerSeries} pcs) of ${jacket.modelCode} to cart`
    );
  };

  const updateCartSeries = (jacketId: number, selectedColor: string, seriesCount: number) => {
    if (seriesCount <= 0) {
      removeFromCart(jacketId, selectedColor);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.jacket.id === jacketId && i.selectedColor === selectedColor
          ? { ...i, seriesCount }
          : i
      )
    );
  };

  const removeFromCart = (jacketId: number, selectedColor: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.jacket.id === jacketId && i.selectedColor === selectedColor))
    );
  };

  const clearCart = () => setCart([]);

  const totalSeries = cart.reduce((acc, i) => acc + i.seriesCount, 0);
  const totalPieces = cart.reduce(
    (acc, i) => acc + i.seriesCount * (i.jacket.piecesPerSeries || 16),
    0
  );
  const subtotalAmount = cart.reduce(
    (acc, i) =>
      acc + i.seriesCount * (i.jacket.piecesPerSeries || 16) * i.jacket.finalPricePerPiece,
    0
  );

  return (
    <StoreContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        isRtl: lang === "ar",
        settings,
        refreshSettings,
        cart,
        addToCart,
        updateCartSeries,
        removeFromCart,
        clearCart,
        totalSeries,
        totalPieces,
        subtotalAmount,
        cartOpen,
        setCartOpen,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] bg-[#0a0a0a] text-white border border-white/15 px-6 py-3.5 rounded-full shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5 tracking-wide">
          <span className="w-5 h-5 rounded-full bg-white text-black flex items-center justify-center text-xs font-black">✓</span>
          <span>{toast}</span>
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
