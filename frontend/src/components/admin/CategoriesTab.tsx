"use client";

import React, { useState } from "react";
import { FolderPlus, Pencil, Trash2, Check, X, Layers } from "lucide-react";
import { Category } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { apiFetch } from "@/lib/api";
import { translateArToEn } from "@/lib/translate";

interface Props {
  categories: Category[];
  onRefresh: () => Promise<void>;
}

const SIZE_PRESETS = [
  "3 - 4 - 5 - 6",
  "7 - 8 - 9 - 10",
  "11 - 12 - 13 - 14",
  "15 - 16 - 17 - 18",
  "46 - 48 - 50 - 52 - 54",
  "1 - 2 - 3 - 4",
];

export default function CategoriesTab({ categories, onRefresh }: Props) {
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [defaultSizes, setDefaultSizes] = useState("46 - 48 - 50 - 52 - 54");
  const [displayOrder, setDisplayOrder] = useState(categories.length + 1);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editAr, setEditAr] = useState("");
  const [editEn, setEditEn] = useState("");
  const [editSizes, setEditSizes] = useState("46 - 48 - 50 - 52 - 54");
  const [editOrder, setEditOrder] = useState(1);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) return;
    setSaving(true);
    try {
      const finalEn = nameEn.trim() || (await translateArToEn(nameAr.trim()));
      await apiFetch(
        "/api/jackets/categories",
        {
          method: "POST",
          body: JSON.stringify({
            nameAr: nameAr.trim(),
            nameEn: finalEn,
            defaultSizes: defaultSizes.trim() || "46 - 48 - 50 - 52 - 54",
            displayOrder,
          }),
        },
        true
      );
      setNameAr("");
      setNameEn("");
      setDefaultSizes("46 - 48 - 50 - 52 - 54");
      setDisplayOrder(categories.length + 2);
      showToast(isAr ? "تمت إضافة القسم بنجاح!" : "Category created!");
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (c: Category) => {
    setEditingId(c.id);
    setEditAr(c.nameAr);
    setEditEn(c.nameEn);
    setEditSizes(c.defaultSizes || "46 - 48 - 50 - 52 - 54");
    setEditOrder(c.displayOrder);
  };

  const handleSaveEdit = async (c: Category) => {
    try {
      await apiFetch(
        `/api/jackets/categories/${c.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            nameAr: editAr.trim(),
            nameEn: editEn.trim(),
            slug: c.slug,
            defaultSizes: editSizes.trim() || "46 - 48 - 50 - 52 - 54",
            displayOrder: editOrder,
          }),
        },
        true
      );
      setEditingId(null);
      showToast(isAr ? "تم تعديل القسم بنجاح!" : "Category updated!");
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error");
    }
  };

  const handleDelete = async (c: Category) => {
    if (!confirm(isAr ? `هل تريد حذف قسم "${c.nameAr}"؟` : `Delete category "${c.nameEn}"?`))
      return;
    try {
      await apiFetch(`/api/jackets/categories/${c.id}`, { method: "DELETE" }, true);
      showToast(isAr ? "تم حذف القسم" : "Category deleted");
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Create Category Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4 h-fit"
      >
        <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-amber-600" />
          {isAr ? "إضافة قسم جديد" : "Add New Category"}
        </h3>
        <div>
          <label className="text-xs font-bold text-slate-600">
            {isAr ? "اسم القسم بالعربي * (يُترجم تلقائياً)" : "Category Name (Arabic) *"}
          </label>
          <input
            required
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            onBlur={async (e) => {
              if (e.target.value.trim()) {
                const en = await translateArToEn(e.target.value);
                setNameEn(en);
              }
            }}
            placeholder={isAr ? "مثال: جاكيتات نسائية شتوية" : "e.g. Women Winter Jackets"}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-600">
            {isAr ? "اسم القسم بالإنجليزي (تلقائي)" : "Category Name (English - Auto)"}
          </label>
          <input
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder={isAr ? "يُترجم تلقائياً..." : "Auto-translated..."}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-600">
            {isAr ? "النمر / المقاسات الافتراضية لهذا القسم *" : "Default Numeric Sizes *"}
          </label>
          <input
            required
            dir="ltr"
            value={defaultSizes}
            onChange={(e) => setDefaultSizes(e.target.value)}
            placeholder="46 - 48 - 50 - 52 - 54"
            className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm font-bold"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {SIZE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDefaultSizes(preset)}
                className="text-[10px] font-bold px-2 py-1 rounded bg-slate-100 hover:bg-slate-900 hover:text-white transition cursor-pointer"
                dir="ltr"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs font-bold text-slate-600">
            {isAr ? "ترتيب الظهور" : "Display Order"}
          </label>
          <input
            type="number"
            min={0}
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value))}
            className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 font-extrabold text-sm cursor-pointer"
        >
          {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "+ إضافة القسم" : "+ Add Category"}
        </button>
      </form>

      {/* Categories List */}
      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-600" />
            {isAr ? `الأقسام الحالية (${categories.length})` : `Existing Categories (${categories.length})`}
          </h3>
        </div>

        <div className="divide-y divide-slate-100">
          {categories.map((c) => {
            const isEditing = editingId === c.id;
            return (
              <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                {isEditing ? (
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      value={editAr}
                      onChange={(e) => setEditAr(e.target.value)}
                      placeholder="عربي"
                      className="px-3 py-1.5 rounded-lg border border-amber-400 text-sm font-bold"
                    />
                    <input
                      value={editEn}
                      onChange={(e) => setEditEn(e.target.value)}
                      placeholder="English"
                      className="px-3 py-1.5 rounded-lg border border-amber-400 text-sm"
                    />
                    <input
                      dir="ltr"
                      value={editSizes}
                      onChange={(e) => setEditSizes(e.target.value)}
                      placeholder="46 - 48 - 50 - 52 - 54"
                      className="px-3 py-1.5 rounded-lg border border-amber-400 text-xs font-bold"
                    />
                    <input
                      type="number"
                      value={editOrder}
                      onChange={(e) => setEditOrder(Number(e.target.value))}
                      className="px-3 py-1.5 rounded-lg border border-amber-400 text-sm"
                    />
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                        #{c.displayOrder}
                      </span>
                      <span className="font-extrabold text-slate-900">{c.nameAr}</span>
                      <span className="text-xs text-slate-500">({c.nameEn})</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs">
                      <span className="text-amber-700 font-semibold">
                        {c.jacketsCount} {isAr ? "موديل" : "jackets"}
                      </span>
                      <span className="bg-slate-100 text-slate-800 font-bold px-2 py-0.5 rounded" dir="ltr">
                        {c.defaultSizes || "46 - 48 - 50 - 52 - 54"}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  {isEditing ? (
                    <>
                      <button
                        onClick={() => handleSaveEdit(c)}
                        className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                        title={isAr ? "حفظ" : "Save"}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title={isAr ? "إلغاء" : "Cancel"}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => startEdit(c)}
                        className="p-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                        title={isAr ? "تعديل القسم" : "Edit"}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                        title={isAr ? "حذف القسم" : "Delete"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
