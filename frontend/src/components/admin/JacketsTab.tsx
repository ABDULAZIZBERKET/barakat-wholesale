"use client";

import React, { useState, useRef } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  X,
  AlertTriangle,
  Search,
  Check,
  ImagePlus,
  Languages,
  Copy,
  Eye,
  EyeOff,
  Download,
  Sliders,
} from "lucide-react";
import { Category, Jacket, JacketColor } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { apiFetch } from "@/lib/api";
import { detectColorFromFile } from "@/lib/colorDetector";
import { translateArToEn } from "@/lib/translate";

interface Props {
  jackets: Jacket[];
  categories: Category[];
  onRefresh: () => Promise<void>;
}

const emptyForm = {
  modelCode: "",
  nameAr: "",
  nameEn: "",
  descriptionAr: "",
  descriptionEn: "",
  categoryId: 1,
  piecesPerSeries: 16,
  pricePerPiece: 25,
  discountPercent: 0,
  stockSeries: 20,
  lowStockThreshold: 5,
  sizesRange: "46 - 48 - 50 - 52 - 54",
  fabricAr: "",
  fabricEn: "",
  season: "Winter 2026",
  isFeatured: false,
  isNewArrival: true,
  isActive: true,
  showPrice: true,
};

export default function JacketsTab({ jackets, categories, onRefresh }: Props) {
  const { lang, settings, showToast } = useStore();
  const isAr = lang === "ar";

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<number | "all">("all");
  const [modalOpen, setModalOpen] = useState(false);

  // Bulk Price / Discount Modal state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkCatId, setBulkCatId] = useState<number>(0); // 0 = all categories
  const [bulkAction, setBulkAction] = useState<"SetDiscountPercent" | "AdjustPricePercent" | "AdjustPriceFixed" | "SetVisibility">("SetDiscountPercent");
  const [bulkValue, setBulkValue] = useState<number>(10);
  const [bulkVisible, setBulkVisible] = useState<boolean>(true);
  const [bulkSaving, setBulkSaving] = useState(false);

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkSaving(true);
    try {
      const res = await apiFetch<{ updatedCount: number }>(
        "/api/jackets/bulk-update",
        {
          method: "POST",
          body: JSON.stringify({
            categoryId: bulkCatId === 0 ? null : bulkCatId,
            action: bulkAction,
            value: bulkValue,
            isActive: bulkVisible,
          }),
        },
        true
      );
      setBulkOpen(false);
      showToast(
        isAr
          ? `تم تحديث ${res.updatedCount} موديلات بنجاح دفعة واحدة!`
          : `Successfully updated ${res.updatedCount} models!`
      );
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Bulk update failed");
    } finally {
      setBulkSaving(false);
    }
  };
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [colors, setColors] = useState<JacketColor[]>([
    { nameAr: "أسود", nameEn: "Black", hex: "#111827" },
  ]);
  const [newColorAr, setNewColorAr] = useState("");
  const [newColorEn, setNewColorEn] = useState("");
  const [newColorHex, setNewColorHex] = useState("#1e3a5f");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const autoTranslateField = async (arValue: string, targetKey: "nameEn" | "fabricEn" | "descriptionEn") => {
    if (!arValue.trim()) return;
    setTranslating(true);
    try {
      const en = await translateArToEn(arValue);
      setForm((prev) => ({ ...prev, [targetKey]: en }));
    } finally {
      setTranslating(false);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    const firstCat = categories[0];
    setForm({
      ...emptyForm,
      categoryId: firstCat?.id || 1,
      sizesRange: firstCat?.defaultSizes || "46 - 48 - 50 - 52 - 54",
      piecesPerSeries: settings.defaultPiecesPerSeries || 16,
    });
    setImages([]);
    setColors([{ nameAr: "أسود", nameEn: "Black", hex: "#111827" }]);
    setModalOpen(true);
  };

  const openEdit = (j: Jacket) => {
    setEditingId(j.id);
    setForm({
      modelCode: j.modelCode,
      nameAr: j.nameAr,
      nameEn: j.nameEn,
      descriptionAr: j.descriptionAr,
      descriptionEn: j.descriptionEn,
      categoryId: j.categoryId,
      piecesPerSeries: j.piecesPerSeries,
      pricePerPiece: j.pricePerPiece,
      discountPercent: j.discountPercent,
      stockSeries: j.stockSeries,
      lowStockThreshold: j.lowStockThreshold,
      sizesRange: j.sizesRange,
      fabricAr: j.fabricAr,
      fabricEn: j.fabricEn,
      season: j.season,
      isFeatured: j.isFeatured,
      isNewArrival: j.isNewArrival,
      isActive: j.isActive,
      showPrice: j.showPrice,
    });
    setImages(j.images || []);
    setColors(j.colors?.length ? j.colors : [{ nameAr: "أسود", nameEn: "Black", hex: "#111827" }]);
    setModalOpen(true);
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fileArray = Array.from(files);
      const fd = new FormData();
      fileArray.forEach((f) => fd.append("files", f));
      const res = await apiFetch<{ urls: string[] }>("/api/uploads", { method: "POST", body: fd }, true);

      const newUrls = res.urls || [];
      setImages((prev) => [...prev, ...newUrls]);

      // Automatically detect each photo's jacket color and link it to that photo!
      const detectedColors: JacketColor[] = [];
      for (let i = 0; i < Math.min(fileArray.length, newUrls.length); i++) {
        const detected = await detectColorFromFile(fileArray[i], newUrls[i]);
        detectedColors.push(detected);
      }

      if (detectedColors.length > 0) {
        setColors((prev) => {
          // If this is a fresh form with only the default unlinked placeholder color, replace it cleanly
          const isOnlyDefaultPlaceholder =
            prev.length === 1 && !prev[0].imageUrl && prev[0].nameEn === "Black" && images.length === 0;
          const base = isOnlyDefaultPlaceholder ? [] : [...prev];

          for (const dc of detectedColors) {
            // Avoid exact duplicate color name unless linked to a different image
            const exists = base.some((c) => c.imageUrl === dc.imageUrl);
            if (!exists) base.push(dc);
          }
          return base;
        });

        showToast(
          isAr
            ? `تم رفع ${newUrls.length} صور واكتشاف ${detectedColors.length} ألوان تلقائياً!`
            : `Uploaded ${newUrls.length} photos & auto-detected ${detectedColors.length} colors!`
        );
      } else {
        showToast(isAr ? "تم رفع الصور بنجاح!" : "Images uploaded!");
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Auto-translate any missing English fields right before saving
      const finalNameEn = form.nameEn.trim() || (await translateArToEn(form.nameAr));
      const finalFabricEn =
        form.fabricEn.trim() || (form.fabricAr.trim() ? await translateArToEn(form.fabricAr) : "");
      const finalDescEn =
        form.descriptionEn.trim() || (form.descriptionAr.trim() ? await translateArToEn(form.descriptionAr) : "");

      const payload = {
        ...form,
        nameEn: finalNameEn,
        fabricEn: finalFabricEn,
        descriptionEn: finalDescEn,
        colors,
        images,
      };
      if (editingId) {
        await apiFetch(`/api/jackets/${editingId}`, { method: "PUT", body: JSON.stringify(payload) }, true);
        showToast(isAr ? "تم تحديث الموديل بنجاح" : "Model updated");
      } else {
        await apiFetch("/api/jackets", { method: "POST", body: JSON.stringify(payload) }, true);
        showToast(isAr ? "تم نشر الجاكيت الجديد بنجاح!" : "New jacket published!");
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStock = async (j: Jacket, delta: number) => {
    const next = Math.max(0, j.stockSeries + delta);
    await apiFetch(
      `/api/jackets/${j.id}/stock`,
      { method: "PATCH", body: JSON.stringify({ stockSeries: next }) },
      true
    );
    await onRefresh();
  };

  const handleDelete = async (j: Jacket) => {
    if (!confirm(isAr ? `هل أنت متأكد من حذف الموديل ${j.modelCode}؟` : `Delete model ${j.modelCode}?`))
      return;
    await apiFetch(`/api/jackets/${j.id}`, { method: "DELETE" }, true);
    showToast(isAr ? "تم حذف الموديل" : "Model deleted");
    await onRefresh();
  };

  const handleDuplicate = (j: Jacket) => {
    setEditingId(null);
    setForm({
      modelCode: `${j.modelCode}-COPY`,
      nameAr: j.nameAr,
      nameEn: j.nameEn,
      descriptionAr: j.descriptionAr,
      descriptionEn: j.descriptionEn,
      categoryId: j.categoryId,
      piecesPerSeries: j.piecesPerSeries,
      pricePerPiece: j.pricePerPiece,
      discountPercent: j.discountPercent,
      stockSeries: j.stockSeries,
      lowStockThreshold: j.lowStockThreshold,
      sizesRange: j.sizesRange,
      fabricAr: j.fabricAr,
      fabricEn: j.fabricEn,
      season: j.season,
      isFeatured: j.isFeatured,
      isNewArrival: j.isNewArrival,
      isActive: true,
      showPrice: j.showPrice,
    });
    setImages([]);
    setColors(j.colors?.length ? j.colors.map((c) => ({ ...c, imageUrl: undefined })) : [{ nameAr: "أسود", nameEn: "Black", hex: "#111827" }]);
    setModalOpen(true);
    showToast(isAr ? "تم نسخ بيانات الموديل — عدّل رقم الموديل وارفع الصور" : "Model duplicated — update code & upload photos");
  };

  const handleToggleActive = async (j: Jacket) => {
    await apiFetch(
      `/api/jackets/${j.id}`,
      {
        method: "PUT",
        body: JSON.stringify({
          modelCode: j.modelCode,
          nameAr: j.nameAr,
          nameEn: j.nameEn,
          descriptionAr: j.descriptionAr,
          descriptionEn: j.descriptionEn,
          categoryId: j.categoryId,
          piecesPerSeries: j.piecesPerSeries,
          pricePerPiece: j.pricePerPiece,
          discountPercent: j.discountPercent,
          stockSeries: j.stockSeries,
          lowStockThreshold: j.lowStockThreshold,
          sizesRange: j.sizesRange,
          colors: j.colors || [],
          images: j.images || [],
          fabricAr: j.fabricAr,
          fabricEn: j.fabricEn,
          season: j.season,
          isFeatured: j.isFeatured,
          isNewArrival: j.isNewArrival,
          isActive: !j.isActive,
          showPrice: j.showPrice,
        }),
      },
      true
    );
    showToast(!j.isActive ? (isAr ? "تم إظهار الموديل بالمتجر" : "Model published") : isAr ? "تم إخفاء الموديل مؤقتاً" : "Model hidden");
    await onRefresh();
  };

  const handleExportInventoryCsv = () => {
    const header = "Category,ModelCode,NameAr,Sizes,PricePerPiece,PiecesPerSeries,StockSeries,TotalPieces,Status";
    const rows = sortedFiltered.map(
      (j) =>
        `"${j.categoryNameAr}","${j.modelCode}","${j.nameAr}","${j.sizesRange}",${j.finalPricePerPiece},${j.piecesPerSeries},${j.stockSeries},${j.stockSeries * j.piecesPerSeries},"${j.isActive ? "Published" : "Hidden"}"`
    );
    const csv = "\uFEFF" + [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `barakat-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const catOrderMap = new Map(categories.map((c) => [c.id, c.displayOrder]));

  // Sort strictly by Category first, then naturally by ModelCode (M114, M116, M119...)
  const sortedFiltered = [...jackets]
    .filter((j) => {
      if (catFilter !== "all" && j.categoryId !== catFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        j.modelCode.toLowerCase().includes(q) ||
        j.nameAr.toLowerCase().includes(q) ||
        j.nameEn.toLowerCase().includes(q) ||
        j.categoryNameAr.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const catA = catOrderMap.get(a.categoryId) ?? 999;
      const catB = catOrderMap.get(b.categoryId) ?? 999;
      if (catA !== catB) return catA - catB;
      if (a.categoryNameAr !== b.categoryNameAr) return a.categoryNameAr.localeCompare(b.categoryNameAr, "ar");
      return a.modelCode.localeCompare(b.modelCode, undefined, { numeric: true, sensitivity: "base" });
    });

  const publishedCount = jackets.filter((j) => j.isActive).length;
  const hiddenCount = jackets.length - publishedCount;
  const totalStockSeries = jackets.reduce((sum, j) => sum + j.stockSeries, 0);
  const totalStockPieces = jackets.reduce((sum, j) => sum + j.stockSeries * (j.piecesPerSeries || 16), 0);
  const lowStockCount = jackets.filter((j) => j.isActive && j.isLowStock).length;

  return (
    <div className="space-y-5">
      {/* Pro Wholesale Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500">{isAr ? "الموديلات المنشورة" : "Published Models"}</div>
          <div className="text-2xl font-black text-slate-950 mt-1">
            {publishedCount}
            <span className="text-xs font-bold text-slate-400 ms-2">
              ({hiddenCount} {isAr ? "مخفي" : "hidden"})
            </span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500">{isAr ? "إجمالي المخزون (ساريات)" : "Total Stock Series"}</div>
          <div className="text-2xl font-black text-slate-950 mt-1">
            {totalStockSeries.toLocaleString()}{" "}
            <span className="text-xs font-bold text-amber-700">{isAr ? "سارية" : "Series"}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500">{isAr ? "إجمالي القطع بالمخزون" : "Total Stock Pieces"}</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {totalStockPieces.toLocaleString()}{" "}
            <span className="text-xs font-bold text-slate-500">{isAr ? "قطعة" : "pcs"}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500">{isAr ? "تنبيهات قرب النفاد" : "Low Stock Alerts"}</div>
          <div className={`text-2xl font-black mt-1 ${lowStockCount > 0 ? "text-rose-600" : "text-emerald-600"}`}>
            {lowStockCount}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? "ابحث برقم الموديل أو القسم أو الاسم..." : "Search by code, category, or name..."}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setBulkOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
            {isAr ? "تعديل جماعي للأسعار/الخصم" : "Bulk Price / Discount"}
          </button>

          <button
            onClick={handleExportInventoryCsv}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            {isAr ? "تصدير المخزون Excel" : "Export Excel"}
          </button>

          <button
            onClick={openCreate}
            className="px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 font-extrabold text-sm flex items-center gap-2 shadow cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {isAr ? "نشر جاكيت جديد" : "Publish New Jacket"}
          </button>
        </div>
      </div>

      {/* Quick Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setCatFilter("all")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer transition ${
            catFilter === "all" ? "bg-slate-950 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          {isAr ? `كل الأقسام (${jackets.length})` : `All (${jackets.length})`}
        </button>
        {categories.map((c) => {
          const count = jackets.filter((j) => j.categoryId === c.id).length;
          return (
            <button
              key={c.id}
              onClick={() => setCatFilter(c.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition ${
                catFilter === c.id ? "bg-slate-950 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {isAr ? c.nameAr : c.nameEn} ({count})
            </button>
          );
        })}
      </div>

      {/* Jackets Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs">
              <tr>
                <th className="py-3 px-4 text-start">{isAr ? "الموديل" : "Model"}</th>
                <th className="py-3 px-4 text-start">{isAr ? "القسم" : "Category"}</th>
                <th className="py-3 px-4 text-center">{isAr ? "السعر (قطعة / سارية)" : "Price (Pc / Series)"}</th>
                <th className="py-3 px-4 text-center">{isAr ? "المخزون (ساريات)" : "Stock (Series)"}</th>
                <th className="py-3 px-4 text-center">{isAr ? "المشاهدات / الطلب" : "Views / Ordered"}</th>
                <th className="py-3 px-4 text-center">{isAr ? "إجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedFiltered.map((j) => (
                <tr key={j.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={j.images?.[0] || "https://via.placeholder.com/80"}
                        alt=""
                        className="w-12 h-14 object-cover rounded-lg border border-slate-200 shrink-0"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold bg-slate-900 text-amber-400 px-2 py-0.5 rounded">
                            {j.modelCode}
                          </span>
                          {!j.isActive && (
                            <span className="text-[10px] font-bold bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                              {isAr ? "مخفي" : "Hidden"}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-slate-900 mt-0.5">
                          {isAr ? j.nameAr : j.nameEn}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {j.piecesPerSeries} {isAr ? "قطعة/سارية" : "pcs/series"}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-slate-600">
                    {isAr ? j.categoryNameAr : j.categoryNameEn}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="font-extrabold text-slate-950">
                      {settings.currencySymbol}
                      {j.finalPricePerPiece.toFixed(2)}
                    </div>
                    <div className="text-xs text-amber-700 font-bold">
                      {settings.currencySymbol}
                      {j.pricePerSeries.toFixed(0)} / {isAr ? "س" : "S"}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => handleQuickStock(j, -1)}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <span
                        className={`min-w-[54px] text-center font-extrabold text-xs px-2 py-1 rounded-lg ${
                          j.isLowStock
                            ? "bg-rose-100 text-rose-700"
                            : "bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {j.stockSeries}
                        {j.isLowStock && <AlertTriangle className="w-3 h-3 inline ms-1" />}
                      </span>
                      <button
                        onClick={() => handleQuickStock(j, 1)}
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center text-xs">
                    <div className="font-semibold text-slate-700">
                      {j.viewsCount} {isAr ? "مشاهدة" : "views"}
                    </div>
                    <div className="font-bold text-emerald-700">
                      {j.orderedSeriesCount} {isAr ? "سارية مطلوبة" : "ordered"}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => handleToggleActive(j)}
                        className={`p-2 rounded-lg cursor-pointer ${
                          j.isActive
                            ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-500"
                        }`}
                        title={j.isActive ? (isAr ? "إخفاء مؤقت" : "Hide") : isAr ? "إظهار بالمتجر" : "Publish"}
                      >
                        {j.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleDuplicate(j)}
                        className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                        title={isAr ? "نسخ الموديل لإضافة موديل مشابه بسرعة" : "Duplicate model"}
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEdit(j)}
                        className="p-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                        title={isAr ? "تعديل" : "Edit"}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(j)}
                        className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                        title={isAr ? "حذف" : "Delete"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-slate-950 text-white px-6 py-4 flex items-center justify-between z-10">
              <h3 className="font-extrabold text-base">
                {editingId
                  ? isAr
                    ? "تعديل بيانات الجاكيت"
                    : "Edit Jacket Model"
                  : isAr
                  ? "نشر جاكيت شتوي جديد"
                  : "Publish New Winter Jacket"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 hover:bg-slate-800 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 text-sm">
              {/* Drag & Drop Photo Uploader */}
              <div className="space-y-2.5">
                <label className="font-bold text-slate-800 block">
                  {isAr ? "صور الجاكيت (اسحب الصور هنا أو اضغط للرفع)" : "Jacket Photos (Drag & Drop or Click)"}
                </label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    handleUploadFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
                    dragOver ? "border-amber-500 bg-amber-50" : "border-slate-300 hover:border-amber-400 bg-slate-50"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadFiles(e.target.files)}
                  />
                  <Upload className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                  <p className="font-bold text-slate-700 text-xs">
                    {uploading
                      ? isAr
                        ? "جاري رفع الصور..."
                        : "Uploading images..."
                      : isAr
                      ? "اسحب وأفلت صور الجاكيت هنا أو اضغط لاختيارها من جهازك"
                      : "Drag & drop jacket photos here, or click to select files"}
                  </p>
                </div>

                {/* Or paste image URL */}
                <div className="flex gap-2">
                  <input
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder={isAr ? "أو الصق رابط صورة مباشر..." : "Or paste an image URL..."}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (imageUrlInput.trim()) {
                        setImages((prev) => [...prev, imageUrlInput.trim()]);
                        setImageUrlInput("");
                      }
                    }}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 text-amber-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {isAr ? "إضافة" : "Add"}
                  </button>
                </div>

                {images.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {images.map((url, idx) => (
                      <div key={idx} className="relative w-20 h-24 rounded-xl overflow-hidden border border-slate-200">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1 end-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                          title={isAr ? "حذف" : "Remove"}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Core Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-600">{isAr ? "رقم الموديل *" : "Model Code *"}</label>
                  <input
                    required
                    value={form.modelCode}
                    onChange={(e) => setForm({ ...form, modelCode: e.target.value })}
                    placeholder="BRK-107"
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">{isAr ? "القسم *" : "Category *"}</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => {
                      const nextCatId = Number(e.target.value);
                      const matchedCat = categories.find((c) => c.id === nextCatId);
                      setForm({
                        ...form,
                        categoryId: nextCatId,
                        sizesRange: matchedCat?.defaultSizes || form.sizesRange,
                      });
                    }}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isAr ? c.nameAr : c.nameEn} ({c.defaultSizes || "46 - 48 - 50 - 52 - 54"})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 flex items-center justify-between">
                    <span>{isAr ? "اسم الجاكيت (عربي) *" : "Name (Arabic) *"}</span>
                    <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                      <Languages className="w-3 h-3" />
                      {translating ? (isAr ? "جاري الترجمة..." : "Translating...") : isAr ? "يُترجم تلقائياً" : "Auto-translates"}
                    </span>
                  </label>
                  <input
                    required
                    value={form.nameAr}
                    onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                    onBlur={(e) => autoTranslateField(e.target.value, "nameEn")}
                    placeholder={isAr ? "اكتب الاسم بالعربي فقط..." : "Type Arabic name..."}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">{isAr ? "اسم الجاكيت (إنجليزي - تلقائي)" : "Name (English - Auto)"}</label>
                  <input
                    value={form.nameEn}
                    onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                    placeholder={isAr ? "يُترجم تلقائياً للإنجليزي..." : "Auto-translated..."}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50"
                  />
                </div>
              </div>

              {/* Wholesale & Stock */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <label className="text-xs font-bold text-slate-600">{isAr ? "سعر القطعة ($)" : "Price/Pc ($)"}</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.pricePerPiece}
                    onChange={(e) => setForm({ ...form, pricePerPiece: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">{isAr ? "خصم مباشر %" : "Discount %"}</label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={form.discountPercent}
                    onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">{isAr ? "القطع بالسارية" : "Pcs / Series"}</label>
                  <input
                    type="number"
                    min={1}
                    value={form.piecesPerSeries}
                    onChange={(e) => setForm({ ...form, piecesPerSeries: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">{isAr ? "المخزون (ساريات)" : "Stock (Series)"}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stockSeries}
                    onChange={(e) => setForm({ ...form, stockSeries: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
              </div>

              {/* Sizes & Fabric */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    {isAr ? "النمر / المقاسات (تلقائي حسب القسم)" : "Numeric Sizes (Auto by Category)"}
                  </label>
                  <input
                    dir="ltr"
                    value={form.sizesRange}
                    onChange={(e) => setForm({ ...form, sizesRange: e.target.value })}
                    placeholder="46 - 48 - 50 - 52 - 54"
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">{isAr ? "الخامة (عربي - يُترجم تلقائياً)" : "Fabric (AR - Auto)"}</label>
                  <input
                    value={form.fabricAr}
                    onChange={(e) => setForm({ ...form, fabricAr: e.target.value })}
                    onBlur={(e) => autoTranslateField(e.target.value, "fabricEn")}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">{isAr ? "حد تنبيه المخزون" : "Low Stock Alert"}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              {/* Colors (Auto-detected from uploaded photos + editable!) */}
              <div className="space-y-2.5 bg-amber-50/50 border border-amber-200/70 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800">
                    {isAr
                      ? "الألوان المتوفرة (تُكتشف تلقائياً من الصور ويمكنك تعديلها)"
                      : "Available Colors (Auto-detected from photos & editable)"}
                  </label>
                  <span className="text-[11px] font-bold text-amber-700">
                    {colors.length} {isAr ? "ألوان" : "colors"}
                  </span>
                </div>
                <div className="space-y-2">
                  {colors.map((c, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-white border border-slate-200"
                    >
                      {c.imageUrl && (
                        <img
                          src={c.imageUrl}
                          alt=""
                          className="w-8 h-9 object-cover rounded-md border border-slate-200 shrink-0"
                        />
                      )}
                      <input
                        type="color"
                        value={c.hex}
                        onChange={(e) =>
                          setColors((prev) =>
                            prev.map((item, idx) => (idx === i ? { ...item, hex: e.target.value } : item))
                          )
                        }
                        className="w-7 h-7 rounded border border-slate-300 cursor-pointer shrink-0"
                      />
                      <input
                        value={c.nameAr}
                        onChange={(e) =>
                          setColors((prev) =>
                            prev.map((item, idx) => (idx === i ? { ...item, nameAr: e.target.value } : item))
                          )
                        }
                        placeholder="الاسم بالعربي"
                        className="flex-1 min-w-[110px] px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold"
                      />
                      <input
                        value={c.nameEn}
                        onChange={(e) =>
                          setColors((prev) =>
                            prev.map((item, idx) => (idx === i ? { ...item, nameEn: e.target.value } : item))
                          )
                        }
                        placeholder="English Name"
                        className="flex-1 min-w-[110px] px-2.5 py-1 rounded-lg border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setColors((prev) => prev.filter((_, idx) => idx !== i))}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    type="color"
                    value={newColorHex}
                    onChange={(e) => setNewColorHex(e.target.value)}
                    className="w-9 h-9 rounded border border-slate-300 cursor-pointer"
                  />
                  <input
                    value={newColorAr}
                    onChange={(e) => setNewColorAr(e.target.value)}
                    placeholder={isAr ? "اسم اللون بالعربي" : "Color (AR)"}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    value={newColorEn}
                    onChange={(e) => setNewColorEn(e.target.value)}
                    placeholder={isAr ? "Color (EN)" : "Color (EN)"}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newColorAr.trim()) {
                        setColors((prev) => [
                          ...prev,
                          { nameAr: newColorAr.trim(), nameEn: newColorEn.trim() || newColorAr.trim(), hex: newColorHex },
                        ]);
                        setNewColorAr("");
                        setNewColorEn("");
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-amber-400 text-xs font-bold cursor-pointer"
                  >
                    + {isAr ? "إضافة لون" : "Add Color"}
                  </button>
                </div>
              </div>

              {/* Descriptions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <textarea
                  rows={2}
                  value={form.descriptionAr}
                  onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })}
                  onBlur={(e) => autoTranslateField(e.target.value, "descriptionEn")}
                  placeholder={isAr ? "وصف الجاكيت بالعربي (يُترجم تلقائياً)..." : "Arabic description (auto-translates)..."}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <textarea
                  rows={2}
                  value={form.descriptionEn}
                  onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                  placeholder={isAr ? "الترجمة الإنجليزية (تلقائي)..." : "English translation (auto)..."}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                />
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap gap-5 pt-1 text-xs font-bold text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  {isAr ? "مميز / الأكثر طلباً" : "Featured / Best Seller"}
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isNewArrival}
                    onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                  />
                  {isAr ? "وصل حديثاً" : "New Arrival"}
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  {isAr ? "ظاهر في المتجر" : "Visible in Store"}
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.showPrice}
                    onChange={(e) => setForm({ ...form, showPrice: e.target.checked })}
                  />
                  {isAr ? "إظهار السعر" : "Show Price"}
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ ونشر" : "Save & Publish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Bulk Price / Discount Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="bg-slate-950 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                {isAr ? "التعديل الجماعي للأسعار والخصومات" : "Bulk Price & Discount Manager"}
              </h3>
              <button onClick={() => setBulkOpen(false)} className="p-1.5 hover:bg-slate-800 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBulkSubmit} className="p-6 space-y-4 text-sm">
              <div>
                <label className="text-xs font-bold text-slate-600">{isAr ? "تطبيق التعديل على:" : "Apply To:"}</label>
                <select
                  value={bulkCatId}
                  onChange={(e) => setBulkCatId(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                >
                  <option value={0}>
                    {isAr ? `جميع الموديلات (${jackets.length})` : `All Models (${jackets.length})`}
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isAr ? c.nameAr : c.nameEn} ({jackets.filter((j) => j.categoryId === c.id).length})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">{isAr ? "نوع التعديل:" : "Action Type:"}</label>
                <select
                  value={bulkAction}
                  onChange={(e) => setBulkAction(e.target.value as typeof bulkAction)}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                >
                  <option value="SetDiscountPercent">
                    {isAr ? "تعيين نسبة خصم (%) — مثلاً 10% أو 0 لإلغاء الخصم" : "Set Discount Percentage (%)"}
                  </option>
                  <option value="AdjustPricePercent">
                    {isAr ? "رفع أو خفض سعر القطعة بنسبة (%) — مثلاً +5 أو -10" : "Adjust Piece Price by % (+5 or -10)"}
                  </option>
                  <option value="AdjustPriceFixed">
                    {isAr ? "زيادة أو تنقيص مبلغ ثابت ($) — مثلاً +2 أو -1.5" : "Adjust Piece Price by Fixed $ (+2 or -1.5)"}
                  </option>
                  <option value="SetVisibility">
                    {isAr ? "إظهار أو إخفاء جميع موديلات القسم" : "Show / Hide Entire Category"}
                  </option>
                </select>
              </div>

              {bulkAction === "SetVisibility" ? (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setBulkVisible(true)}
                    className={`flex-1 py-2.5 rounded-xl font-bold border cursor-pointer ${
                      bulkVisible ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-700 border-slate-300"
                    }`}
                  >
                    {isAr ? "إظهار بالمتجر" : "Publish All"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkVisible(false)}
                    className={`flex-1 py-2.5 rounded-xl font-bold border cursor-pointer ${
                      !bulkVisible ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"
                    }`}
                  >
                    {isAr ? "إخفاء مؤقت" : "Hide All"}
                  </button>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    {bulkAction === "SetDiscountPercent"
                      ? isAr
                        ? "نسبة الخصم (0 إلى 90%)"
                        : "Discount % (0 - 90)"
                      : bulkAction === "AdjustPricePercent"
                      ? isAr
                        ? "النسبة المئوية (+ للزيادة، - للتخفيض)"
                        : "Percentage (+ increase, - decrease)"
                      : isAr
                      ? `المبلغ بـ ${settings.currencySymbol} (+ للزيادة، - للتخفيض)`
                      : `Amount in ${settings.currencySymbol}`}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={bulkValue}
                    onChange={(e) => setBulkValue(Number(e.target.value))}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 font-extrabold text-base"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setBulkOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={bulkSaving}
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold cursor-pointer"
                >
                  {bulkSaving ? (isAr ? "جاري التطبيق..." : "Applying...") : isAr ? "تطبيق التعديل الجماعي" : "Apply Bulk Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
