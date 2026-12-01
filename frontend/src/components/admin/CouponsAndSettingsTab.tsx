"use client";

import React, { useState, useRef } from "react";
import { Tag, Plus, Trash2, Save, KeyRound, Upload, X, Power, Download, RotateCcw } from "lucide-react";
import { Coupon, StoreSettings } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { API_BASE, apiFetch, getAuthToken } from "@/lib/api";
import { translateArToEn } from "@/lib/translate";

interface CouponsProps {
  coupons: Coupon[];
  onRefresh: () => Promise<void>;
}

export function CouponsTab({ coupons, onRefresh }: CouponsProps) {
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [code, setCode] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [discountType, setDiscountType] = useState("Percent");
  const [discountValue, setDiscountValue] = useState(10);
  const [minSeries, setMinSeries] = useState(3);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        "/api/coupons",
        {
          method: "POST",
          body: JSON.stringify({
            code,
            titleAr: titleAr || `خصم ${discountValue}${discountType === "Percent" ? "%" : "$"}`,
            titleEn: titleEn || `${discountValue}${discountType === "Percent" ? "%" : "$"} Off`,
            discountType,
            discountValue,
            minSeries,
            isActive: true,
          }),
        },
        true
      );
      setCode("");
      setTitleAr("");
      setTitleEn("");
      showToast(isAr ? "تم إنشاء كوبون الخصم بنجاح!" : "Promo coupon created!");
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed");
    }
  };

  const handleToggle = async (c: Coupon) => {
    await apiFetch(`/api/coupons/${c.id}`, { method: "PUT", body: JSON.stringify({ ...c, isActive: !c.isActive }) }, true);
    await onRefresh();
  };

  const handleDelete = async (id: number) => {
    await apiFetch(`/api/coupons/${id}`, { method: "DELETE" }, true);
    showToast(isAr ? "تم حذف الكوبون" : "Coupon deleted");
    await onRefresh();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3.5 h-fit"
      >
        <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
          <Tag className="w-4 h-4 text-amber-600" />
          {isAr ? "إنشاء كود خصم جديد" : "Create New Promo Code"}
        </h3>
        <div>
          <label className="text-xs font-bold text-slate-600">{isAr ? "الكود *" : "Code *"}</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="WINTER15"
            className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm uppercase font-bold"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-600">{isAr ? "وصف العرض (عربي)" : "Title (AR)"}</label>
          <input
            value={titleAr}
            onChange={(e) => setTitleAr(e.target.value)}
            placeholder="خصم 15% لطلبات الشتاء"
            className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-bold text-slate-600">{isAr ? "نوع الخصم" : "Type"}</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="Percent">{isAr ? "نسبة مئوية (%)" : "Percent (%)"}</option>
              <option value="Fixed">{isAr ? "مبلغ ثابت ($)" : "Fixed ($)"}</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">{isAr ? "القيمة" : "Value"}</label>
            <input
              type="number"
              required
              min={1}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-bold text-slate-600">{isAr ? "الحد الأدنى للساريات" : "Min Series Required"}</label>
          <input
            type="number"
            min={1}
            value={minSeries}
            onChange={(e) => setMinSeries(Number(e.target.value))}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {isAr ? "إضافة الكوبون" : "Create Coupon"}
        </button>
      </form>

      {/* Active Coupons List */}
      <div className="lg:col-span-2 space-y-3">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base text-slate-950 bg-amber-100 px-3 py-0.5 rounded-lg">
                  {c.code}
                </span>
                <span className="text-xs font-bold text-emerald-700">
                  {c.discountType === "Percent" ? `${c.discountValue}%` : `$${c.discountValue}`}
                </span>
                <span className="text-xs text-slate-500">
                  • {isAr ? `حد أدنى ${c.minSeries} سارية` : `Min ${c.minSeries} series`}
                </span>
              </div>
              <div className="text-xs text-slate-600 mt-1">{isAr ? c.titleAr : c.titleEn}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {isAr ? `تم استخدامه ${c.usageCount} مرة` : `Used ${c.usageCount} times`}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleToggle(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  c.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"
                }`}
              >
                {c.isActive ? (isAr ? "مفعّل" : "Active") : isAr ? "متوقف" : "Paused"}
              </button>
              <button
                onClick={() => handleDelete(c.id)}
                className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SettingsTab() {
  const { lang, settings, refreshSettings, showToast } = useStore();
  const isAr = lang === "ar";
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingDarkLogo, setUploadingDarkLogo] = useState(false);
  const [uploadingCraftImg, setUploadingCraftImg] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const darkLogoInputRef = useRef<HTMLInputElement>(null);
  const craftInputRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const backupFileRef = useRef<HTMLInputElement>(null);

  const handleDownloadBackup = async () => {
    setBackingUp(true);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/api/settings/backup`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Backup download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `barakat-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(isAr ? "تم تحميل النسخة الاحتياطية الكاملة بنجاح!" : "Full backup downloaded!");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Backup failed");
    } finally {
      setBackingUp(false);
    }
  };

  const handleRestoreBackup = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (
      !confirm(
        isAr
          ? "سيتم استبدال الموديلات والأقسام والإعدادات الحالية بمحتوى ملف النسخة الاحتياطية. هل تريد المتابعة؟"
          : "This will replace current jackets, categories & settings with the backup file. Continue?"
      )
    )
      return;

    setRestoring(true);
    try {
      const text = await files[0].text();
      const parsed = JSON.parse(text);
      const res = await apiFetch<{ restoredCategories: number; restoredJackets: number }>(
        "/api/settings/restore-backup",
        { method: "POST", body: JSON.stringify(parsed) },
        true
      );
      await refreshSettings();
      showToast(
        isAr
          ? `تمت الاستعادة بنجاح (${res.restoredJackets} موديل و ${res.restoredCategories} أقسام)!`
          : `Restored ${res.restoredJackets} jackets & ${res.restoredCategories} categories!`
      );
      window.location.reload();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Restore failed");
    } finally {
      setRestoring(false);
      if (backupFileRef.current) backupFileRef.current.value = "";
    }
  };

  const handleUploadLogo = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("files", files[0]);
      const res = await apiFetch<{ urls: string[] }>("/api/uploads", { method: "POST", body: fd }, true);
      if (res.urls?.[0]) {
        setForm((prev) => ({ ...prev, logoUrl: res.urls[0] }));
        showToast(isAr ? "تم رفع الشعار! اضغط حفظ الإعدادات لتأكيده" : "Logo uploaded! Click Save Settings");
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Logo upload failed");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleUploadDarkLogo = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingDarkLogo(true);
    try {
      const fd = new FormData();
      fd.append("files", files[0]);
      const res = await apiFetch<{ urls: string[] }>("/api/uploads", { method: "POST", body: fd }, true);
      if (res.urls?.[0]) {
        setForm((prev) => ({ ...prev, logoDarkUrl: res.urls[0] }));
        showToast(isAr ? "تم رفع الشعار الأسود! اضغط حفظ الإعدادات" : "Dark logo uploaded! Click Save Settings");
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Logo upload failed");
    } finally {
      setUploadingDarkLogo(false);
    }
  };

  const parseCraftImages = (s: StoreSettings): string[] => {
    try {
      const parsed = JSON.parse(s.craftsmanshipImagesJson || "[]");
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
    return s.craftsmanshipImageUrl ? [s.craftsmanshipImageUrl] : [];
  };

  const [craftImages, setCraftImages] = useState<string[]>(() => parseCraftImages(settings));

  const handleUploadCraftImg = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingCraftImg(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append("files", f));
      const res = await apiFetch<{ urls: string[] }>("/api/uploads", { method: "POST", body: fd }, true);
      if (res.urls?.length) {
        const nextList = [...craftImages, ...res.urls];
        setCraftImages(nextList);
        setForm((prev) => ({
          ...prev,
          craftsmanshipImageUrl: nextList[0] || "",
          craftsmanshipImagesJson: JSON.stringify(nextList),
        }));
        showToast(
          isAr
            ? `تمت إضافة ${res.urls.length} صور لقسم شريكك الموثوق! اضغط حفظ الإعدادات`
            : `Added ${res.urls.length} photos! Click Save Settings`
        );
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingCraftImg(false);
    }
  };

  const handleRemoveCraftImg = (idx: number) => {
    const nextList = craftImages.filter((_, i) => i !== idx);
    setCraftImages(nextList);
    setForm((prev) => ({
      ...prev,
      craftsmanshipImageUrl: nextList[0] || "",
      craftsmanshipImagesJson: JSON.stringify(nextList),
    }));
  };

  const [togglingMaintenance, setTogglingMaintenance] = useState(false);

  const handleToggleMaintenanceNow = async () => {
    setTogglingMaintenance(true);
    try {
      const nextVal = !form.isMaintenanceMode;
      const updatedPayload = { ...form, isMaintenanceMode: nextVal };
      await apiFetch("/api/settings", { method: "PUT", body: JSON.stringify(updatedPayload) }, true);
      setForm(updatedPayload);
      await refreshSettings();
      showToast(
        nextVal
          ? isAr
            ? "تم تفعيل وضع التحديث — الزوار يرون الآن صفحة الصيانة"
            : "Maintenance Mode ON — visitors see the maintenance page"
          : isAr
          ? "تم إعادة فتح المتجر للزوار بنجاح!"
          : "Storefront is LIVE again!"
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to toggle maintenance mode");
    } finally {
      setTogglingMaintenance(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/settings", { method: "PUT", body: JSON.stringify(form) }, true);
      await refreshSettings();
      showToast(isAr ? "تم حفظ إعدادات المتجر بنجاح!" : "Store settings saved!");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        "/api/auth/change-password",
        { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) },
        true
      );
      setCurrentPassword("");
      setNewPassword("");
      showToast(isAr ? "تم تحديث كلمة المرور بنجاح" : "Password updated");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleSaveSettings}
        className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 text-sm"
      >
        <h3 className="font-extrabold text-base text-slate-900">
          {isAr ? "إعدادات المتجر والشعار والتواصل" : "Store, Brand Logo & WhatsApp Settings"}
        </h3>

        {/* 1-Click Maintenance Mode Control Card */}
        <div
          className={`p-4 rounded-2xl border-2 transition space-y-3 ${
            form.isMaintenanceMode
              ? "bg-rose-50 border-rose-400"
              : "bg-emerald-50/60 border-emerald-200"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  form.isMaintenanceMode ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"
                }`}
              >
                <Power className="w-5 h-5" />
              </div>
              <div>
                <div className="font-extrabold text-sm text-slate-950">
                  {form.isMaintenanceMode
                    ? isAr
                      ? "الموقع معطّل حالياً (وضع التحديث والصيانة مفعّل)"
                      : "Site is Currently PAUSED (Maintenance Mode ON)"
                    : isAr
                    ? "الموقع يعمل ومفتوح للزوار"
                    : "Storefront is LIVE & Open"}
                </div>
                <div className="text-xs text-slate-600">
                  {isAr
                    ? "عطّل المتجر بضغطة زر أثناء تعديل الأسعار أو إضافة موديلات جديدة، بينما تبقى لوحة التحكم شغّالة لك"
                    : "Pause the storefront in 1 click while updating models or prices; Admin Dashboard stays active"}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={togglingMaintenance}
              onClick={handleToggleMaintenanceNow}
              className={`px-5 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 shadow cursor-pointer transition ${
                form.isMaintenanceMode
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : "bg-rose-600 hover:bg-rose-500 text-white"
              }`}
            >
              <Power className="w-4 h-4" />
              {togglingMaintenance
                ? isAr
                  ? "جاري التبديل..."
                  : "Switching..."
                : form.isMaintenanceMode
                ? isAr
                  ? "إعادة تشغيل الموقع الآن"
                  : "Re-Open Site Now"
                : isAr
                ? "تعطيل الموقع (وضع التحديث)"
                : "Enable Maintenance Mode"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div>
              <label className="text-[11px] font-bold text-slate-600">
                {isAr ? "رسالة صفحة التحديث (عربي - يُترجم تلقائياً)" : "Maintenance Message (AR)"}
              </label>
              <input
                value={form.maintenanceMessageAr || ""}
                onChange={(e) => setForm({ ...form, maintenanceMessageAr: e.target.value })}
                onBlur={async (e) => {
                  if (e.target.value.trim()) {
                    const en = await translateArToEn(e.target.value);
                    setForm((prev) => ({ ...prev, maintenanceMessageEn: en }));
                  }
                }}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">
                {isAr ? "رسالة صفحة التحديث (إنجليزي)" : "Maintenance Message (EN)"}
              </label>
              <input
                value={form.maintenanceMessageEn || ""}
                onChange={(e) => setForm({ ...form, maintenanceMessageEn: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
              />
            </div>
          </div>
        </div>

        {/* Dual Brand Logo Uploaders (Light for Dark BG + Dark for White BG) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* White / Light Logo */}
          <div className="p-4 rounded-2xl bg-slate-950 text-white border border-slate-800 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-3">
              {form.logoUrl ? (
                <div className="relative w-16 h-16 rounded-xl bg-black/60 p-1.5 flex items-center justify-center border border-white/20 shrink-0">
                  <img src={form.logoUrl} alt="White Logo" className="max-w-full max-h-full object-contain" />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, logoUrl: "" })}
                    className="absolute -top-2 -end-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-xl bg-white/10 text-white/60 flex items-center justify-center font-extrabold text-xs text-center p-1 shrink-0">
                  {isAr ? "أبيض" : "WHITE"}
                </div>
              )}
              <div>
                <div className="font-extrabold text-sm">
                  {isAr ? "الشعار الأبيض (للخلفيات السوداء)" : "White Logo (Dark Backgrounds)"}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isAr ? "يظهر فوق الهيرو والفوتر الداكن" : "Shown over Hero & dark Footer"}
                </div>
              </div>
            </div>
            <div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadLogo(e.target.files)}
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                disabled={uploadingLogo}
                className="w-full px-4 py-2 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {uploadingLogo ? (isAr ? "جاري الرفع..." : "Uploading...") : isAr ? "رفع الشعار الأبيض" : "Upload White Logo"}
              </button>
            </div>
          </div>

          {/* Black / Dark Logo */}
          <div className="p-4 rounded-2xl bg-white text-slate-950 border border-slate-300 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-3">
              {form.logoDarkUrl ? (
                <div className="relative w-16 h-16 rounded-xl bg-slate-100 p-1.5 flex items-center justify-center border border-slate-300 shrink-0">
                  <img src={form.logoDarkUrl} alt="Black Logo" className="max-w-full max-h-full object-contain" />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, logoDarkUrl: "" })}
                    className="absolute -top-2 -end-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center font-extrabold text-xs text-center p-1 shrink-0">
                  {isAr ? "أسود" : "BLACK"}
                </div>
              )}
              <div>
                <div className="font-extrabold text-sm">
                  {isAr ? "الشعار الأسود (للخلفيات البيضاء)" : "Black Logo (White Backgrounds)"}
                </div>
                <div className="text-[11px] text-slate-500">
                  {isAr ? "يظهر بالهيدر الأبيض وأيقونة التبويب" : "Shown on white Header & Favicon"}
                </div>
              </div>
            </div>
            <div>
              <input
                ref={darkLogoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadDarkLogo(e.target.files)}
              />
              <button
                type="button"
                onClick={() => darkLogoInputRef.current?.click()}
                disabled={uploadingDarkLogo}
                className="w-full px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {uploadingDarkLogo ? (isAr ? "جاري الرفع..." : "Uploading...") : isAr ? "رفع الشعار الأسود" : "Upload Black Logo"}
              </button>
            </div>
          </div>
        </div>

        {/* Why Barakat / Craftsmanship Multi-Photo Slideshow Uploader */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-extrabold text-slate-900 text-sm">
                {isAr ? "صور قسم (شريكك الموثوق / لماذا بركات)" : "Why Barakat Slideshow Photos"}
              </div>
              <div className="text-xs text-slate-500">
                {isAr
                  ? "أضف عدة صور ليتم التبديل بينها بسلاسة وجاذبية تلقائياً في الصفحة الرئيسية"
                  : "Upload multiple photos to smoothly crossfade in the Why Barakat showcase"}
              </div>
            </div>

            <div>
              <input
                ref={craftInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadCraftImg(e.target.files)}
              />
              <button
                type="button"
                onClick={() => craftInputRef.current?.click()}
                disabled={uploadingCraftImg}
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {uploadingCraftImg
                  ? isAr
                    ? "جاري الرفع..."
                    : "Uploading..."
                  : isAr
                  ? "+ إضافة صور للقسم"
                  : "+ Add Photos"}
              </button>
            </div>
          </div>

          {craftImages.length > 0 && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {craftImages.map((url, idx) => (
                <div
                  key={url + idx}
                  className="relative w-20 h-24 rounded-xl overflow-hidden border border-slate-300 bg-white"
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveCraftImg(idx)}
                    className="absolute top-1 end-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                    title={isAr ? "حذف الصورة" : "Remove"}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold text-slate-600">{isAr ? "اسم البراند (عربي)" : "Brand Name (AR)"}</label>
            <input
              value={form.brandNameAr}
              onChange={(e) => setForm({ ...form, brandNameAr: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">{isAr ? "اسم البراند (إنجليزي)" : "Brand Name (EN)"}</label>
            <input
              value={form.brandNameEn}
              onChange={(e) => setForm({ ...form, brandNameEn: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">
              {isAr ? "رقم الواتساب لاستقبال الطلبات" : "WhatsApp Order Number"}
            </label>
            <input
              dir="ltr"
              value={form.whatsAppNumber}
              onChange={(e) => setForm({ ...form, whatsAppNumber: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 font-bold"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-bold text-slate-600">{isAr ? "رمز العملة" : "Currency"}</label>
              <input
                value={form.currencySymbol}
                onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">{isAr ? "القطع/سارية" : "Pcs/Series"}</label>
              <input
                type="number"
                value={form.defaultPiecesPerSeries}
                onChange={(e) => setForm({ ...form, defaultPiecesPerSeries: Number(e.target.value) })}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold text-slate-600">
              {isAr ? "العنوان (عربي - يُترجم تلقائياً)" : "Address (AR - Auto)"}
            </label>
            <input
              value={form.addressAr}
              onChange={(e) => setForm({ ...form, addressAr: e.target.value })}
              onBlur={async (e) => {
                if (e.target.value.trim()) {
                  const en = await translateArToEn(e.target.value);
                  setForm((prev) => ({ ...prev, addressEn: en }));
                }
              }}
              placeholder={isAr ? "أدخل عنوان الشركة بالعربي..." : "Company address in Arabic..."}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">{isAr ? "العنوان (إنجليزي)" : "Address (EN)"}</label>
            <input
              value={form.addressEn}
              onChange={(e) => setForm({ ...form, addressEn: e.target.value })}
              placeholder="Company address in English..."
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
        </div>

        {/* Social Links & WhatsApp Channel */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="font-extrabold text-xs text-slate-800">
            {isAr ? "روابط التواصل الاجتماعي وقناة الواتساب (تظهر في أسفل المتجر)" : "Social Media & WhatsApp Channel Links"}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-600">{isAr ? "رابط صفحة فيسبوك" : "Facebook URL"}</label>
              <input
                dir="ltr"
                value={form.facebookUrl || ""}
                onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                placeholder="https://facebook.com/..."
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">{isAr ? "رابط حساب إنستغرام" : "Instagram URL"}</label>
              <input
                dir="ltr"
                value={form.instagramUrl || ""}
                onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                placeholder="https://instagram.com/..."
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">{isAr ? "رابط قناة الواتساب" : "WhatsApp Channel URL"}</label>
              <input
                dir="ltr"
                value={form.whatsAppChannelUrl || ""}
                onChange={(e) => setForm({ ...form, whatsAppChannelUrl: e.target.value })}
                placeholder="https://whatsapp.com/channel/..."
                className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold text-slate-600">
              {isAr ? "الشريط الإعلاني (عربي - يُترجم تلقائياً)" : "Announcement (AR - Auto)"}
            </label>
            <input
              value={form.announcementAr}
              onChange={(e) => setForm({ ...form, announcementAr: e.target.value })}
              onBlur={async (e) => {
                if (e.target.value.trim()) {
                  const en = await translateArToEn(e.target.value);
                  setForm((prev) => ({ ...prev, announcementEn: en }));
                }
              }}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">{isAr ? "الشريط الإعلاني (إنجليزي)" : "Announcement (EN)"}</label>
            <input
              value={form.announcementEn}
              onChange={(e) => setForm({ ...form, announcementEn: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-1 text-xs font-bold text-slate-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showPricesPublicly}
              onChange={(e) => setForm({ ...form, showPricesPublicly: e.target.checked })}
            />
            {isAr ? "إظهار الأسعار للزوار في المتجر" : "Show Wholesale Prices Publicly"}
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showAnnouncement}
              onChange={(e) => setForm({ ...form, showAnnouncement: e.target.checked })}
            />
            {isAr ? "إظهار الشريط الإعلاني العلوي" : "Show Top Announcement Bar"}
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ الإعدادات" : "Save Settings"}
        </button>
      </form>

      {/* Right Column: Password Change + Full Backup & Restore */}
      <div className="space-y-5 h-fit">
        {/* 1-Click Full Backup & Restore Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3.5">
          <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
            <Download className="w-4 h-4 text-emerald-600" />
            {isAr ? "النسخ الاحتياطي والاستعادة (Backup)" : "Full Backup & Restore"}
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            {isAr
              ? "احفظ نسخة احتياطية كاملة (الموديلات، الأسعار، الأقسام، الشعارات، والإعدادات) بملف واحد على جهازك، واستعدها بأي وقت بضغطة زر."
              : "Download a complete backup of all jackets, categories, logos & settings in one file, and restore anytime."}
          </p>

          <button
            type="button"
            onClick={handleDownloadBackup}
            disabled={backingUp}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {backingUp
              ? isAr
                ? "جاري تجهيز النسخة..."
                : "Exporting..."
              : isAr
              ? "تحميل نسخة احتياطية كاملة (JSON)"
              : "Download Full Backup (JSON)"}
          </button>

          <input
            ref={backupFileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => handleRestoreBackup(e.target.files)}
          />
          <button
            type="button"
            onClick={() => backupFileRef.current?.click()}
            disabled={restoring}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {restoring
              ? isAr
                ? "جاري الاستعادة..."
                : "Restoring..."
              : isAr
              ? "استعادة من ملف نسخة احتياطية"
              : "Restore From Backup File"}
          </button>
        </div>

        {/* Password Change */}
        <form
          onSubmit={handleChangePassword}
          className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3.5"
        >
        <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-amber-600" />
          {isAr ? "تغيير كلمة مرور لوحة التحكم" : "Change Admin Password"}
        </h3>
        <div>
          <label className="text-xs font-bold text-slate-600">{isAr ? "كلمة المرور الحالية" : "Current Password"}</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-600">{isAr ? "كلمة المرور الجديدة" : "New Password"}</label>
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 font-extrabold text-sm cursor-pointer"
        >
          {isAr ? "تحديث كلمة المرور" : "Update Password"}
        </button>
      </form>
      </div>
    </div>
  );
}
