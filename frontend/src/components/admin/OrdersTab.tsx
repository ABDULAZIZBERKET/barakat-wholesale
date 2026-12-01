"use client";

import React, { useState } from "react";
import {
  Download,
  MessageCircle,
  Printer,
  Search,
  ChevronDown,
  ChevronUp,
  Trash2,
  CheckCircle2,
  X,
  Plus,
  Minus,
} from "lucide-react";
import { WholesaleOrder } from "@/lib/types";
import { useStore } from "@/context/StoreContext";
import { API_BASE, apiFetch, getAuthToken } from "@/lib/api";

interface Props {
  orders: WholesaleOrder[];
  onRefresh: () => Promise<void>;
}

const STATUSES = ["New", "Contacted", "Preparing", "Shipped", "Completed", "Cancelled"];

const statusBadge: Record<string, string> = {
  New: "bg-blue-100 text-blue-800",
  Contacted: "bg-amber-100 text-amber-800",
  Preparing: "bg-purple-100 text-purple-800",
  Shipped: "bg-cyan-100 text-cyan-800",
  Completed: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-rose-100 text-rose-800",
};

const statusAr: Record<string, string> = {
  New: "طلب واتساب (بانتظار التأكيد)",
  Contacted: "جاري التفاوض",
  Preparing: "تم التأكيد • قيد التجهيز",
  Shipped: "تم الشحن",
  Completed: "تم البيع ✓",
  Cancelled: "لم يتم البيع / ملغي",
};

export default function OrdersTab({ orders, onRefresh }: Props) {
  const { lang, settings, showToast } = useStore();
  const isAr = lang === "ar";

  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(orders[0]?.id ?? null);

  // Confirm / Edit Sale Modal state
  const [confirmingOrder, setConfirmingOrder] = useState<WholesaleOrder | null>(null);
  const [editItems, setEditItems] = useState<{ itemId: number; modelCode: string; name: string; seriesCount: number; piecesPerSeries: number; unitPrice: number }[]>([]);
  const [agreedTotal, setAgreedTotal] = useState<string>("");
  const [adminNotes, setAdminNotes] = useState<string>("");
  const [confirmingSaving, setConfirmingSaving] = useState(false);

  const openConfirmModal = (order: WholesaleOrder) => {
    setConfirmingOrder(order);
    setEditItems(
      order.items.map((it) => ({
        itemId: it.id,
        modelCode: it.modelCode,
        name: isAr ? it.jacketNameAr : it.jacketNameEn,
        seriesCount: it.seriesCount,
        piecesPerSeries: it.piecesPerSeries,
        unitPrice: it.unitPricePerPiece,
      }))
    );
    setAgreedTotal(order.totalAmount.toFixed(2));
    setAdminNotes(order.adminNotes || "");
  };

  const updateEditItemSeries = (itemId: number, nextSeries: number) => {
    const updated = editItems.map((it) =>
      it.itemId === itemId ? { ...it, seriesCount: Math.max(0, nextSeries) } : it
    );
    setEditItems(updated);
    const recalculated = updated.reduce(
      (sum, it) => sum + it.seriesCount * it.piecesPerSeries * it.unitPrice,
      0
    );
    setAgreedTotal(recalculated.toFixed(2));
  };

  const handleConfirmSaleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmingOrder) return;
    setConfirmingSaving(true);
    try {
      await apiFetch(
        `/api/orders/${confirmingOrder.id}/confirm-sale`,
        {
          method: "PUT",
          body: JSON.stringify({
            items: editItems.map((it) => ({ itemId: it.itemId, seriesCount: it.seriesCount })),
            agreedTotalAmount: agreedTotal ? Number(agreedTotal) : null,
            adminNotes,
          }),
        },
        true
      );
      setConfirmingOrder(null);
      showToast(
        isAr
          ? "تم تأكيد البيع بنجاح وتحديث المبيعات والمخزون!"
          : "Sale confirmed & inventory/revenue updated!"
      );
      await onRefresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to confirm sale");
    } finally {
      setConfirmingSaving(false);
    }
  };

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    await apiFetch(
      `/api/orders/${orderId}/status`,
      { method: "PATCH", body: JSON.stringify({ status: newStatus }) },
      true
    );
    showToast(isAr ? "تم تحديث حالة الطلب والمخزون" : "Order status updated");
    await onRefresh();
  };

  const handleDelete = async (orderId: number) => {
    if (!confirm(isAr ? "هل تريد حذف هذا الطلب؟" : "Delete this order?")) return;
    await apiFetch(`/api/orders/${orderId}`, { method: "DELETE" }, true);
    showToast(isAr ? "تم حذف الطلب" : "Order deleted");
    await onRefresh();
  };

  const handleExportCsv = async () => {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE}/api/orders/export-csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `barakat-wholesale-orders.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = orders.filter((o) => {
    if (statusFilter !== "All" && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.companyName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? "بحث برقم الطلب أو اسم الزبون..." : "Search order #, customer..."}
              className="w-full ps-9 pe-3 py-2 rounded-xl bg-white border border-slate-300 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm font-semibold"
          >
            <option value="All">{isAr ? "كل الحالات" : "All Statuses"}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {isAr ? statusAr[s] : s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            onClick={handleExportCsv}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {isAr ? "تصدير Excel (CSV)" : "Export Excel (CSV)"}
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            {isAr ? "طباعة / PDF" : "Print / PDF"}
          </button>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 text-slate-500 font-bold">
            {isAr ? "لا توجد طلبات مطابقة حالياً" : "No matching wholesale orders"}
          </div>
        ) : (
          filtered.map((order) => {
            const isExpanded = expandedId === order.id;
            const customerPhoneClean = order.customerPhone.replace(/\D/g, "");
            const replyWa = `https://wa.me/${customerPhoneClean}?text=${encodeURIComponent(
              isAr
                ? `السلام عليكم ${order.customerName}، معك ${settings.brandNameAr} بخصوص طلب الجملة رقم ${order.orderNumber} (${order.totalSeries} سارية / ${order.totalPieces} قطعة).`
                : `Hello ${order.customerName}, this is ${settings.brandNameEn} regarding wholesale order ${order.orderNumber}.`
            )}`;

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-slate-950 text-sm">{order.orderNumber}</span>
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                          statusBadge[order.status] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {isAr ? statusAr[order.status] || order.status : order.status}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(order.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-800">
                      {order.customerName}{" "}
                      {order.companyName && (
                        <span className="text-xs font-medium text-slate-500">({order.companyName})</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap gap-3">
                      <span dir="ltr">{order.customerPhone}</span>
                      {(order.customerCity || order.customerCountry) && (
                        <span>
                          • {order.customerCity} {order.customerCountry}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-end">
                      <div className="text-xs font-extrabold text-amber-700">
                        {order.totalSeries} {isAr ? "سارية" : "Series"} ({order.totalPieces}{" "}
                        {isAr ? "قطعة" : "pcs"})
                      </div>
                      <div className="text-base font-extrabold text-slate-950">
                        {settings.currencySymbol}
                        {order.totalAmount.toFixed(2)}
                      </div>
                    </div>

                    <button
                      onClick={() => openConfirmModal(order)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer no-print ${
                        order.status === "Completed"
                          ? "bg-amber-100 hover:bg-amber-200 text-amber-900"
                          : "bg-emerald-600 hover:bg-emerald-500 text-white shadow"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {order.status === "Completed"
                        ? isAr
                          ? "تعديل البيع"
                          : "Edit Sale"
                        : isAr
                        ? "هل تم البيع؟ تأكيد"
                        : "Confirm Sale"}
                    </button>

                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-slate-50 no-print"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {isAr ? statusAr[s] : s}
                        </option>
                      ))}
                    </select>

                    <a
                      href={replyWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 no-print"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {isAr ? "رد واتساب" : "Reply"}
                    </a>

                    <button
                      onClick={() => setExpandedId(isExpanded ? null : order.id)}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer no-print"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    <button
                      onClick={() => handleDelete(order.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer no-print"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5 space-y-3">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="text-slate-500 border-b border-slate-200">
                          <tr>
                            <th className="py-2 text-start">{isAr ? "رقم الموديل" : "Model Code"}</th>
                            <th className="py-2 text-start">{isAr ? "الجاكيت" : "Jacket"}</th>
                            <th className="py-2 text-start">{isAr ? "اللون" : "Color"}</th>
                            <th className="py-2 text-center">{isAr ? "الساريات" : "Series"}</th>
                            <th className="py-2 text-center">{isAr ? "القطع" : "Pieces"}</th>
                            <th className="py-2 text-end">{isAr ? "الإجمالي" : "Total"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70">
                          {order.items.map((item) => (
                            <tr key={item.id}>
                              <td className="py-2 font-extrabold text-slate-900">{item.modelCode}</td>
                              <td className="py-2 font-semibold">
                                {isAr ? item.jacketNameAr : item.jacketNameEn}
                              </td>
                              <td className="py-2 text-slate-600">{item.selectedColor}</td>
                              <td className="py-2 text-center font-extrabold text-amber-700">
                                {item.seriesCount}
                              </td>
                              <td className="py-2 text-center">{item.totalPieces}</td>
                              <td className="py-2 text-end font-bold">
                                {settings.currencySymbol}
                                {item.lineTotal.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {order.notes && (
                      <div className="text-xs bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-amber-950">
                        <strong>{isAr ? "ملاحظات الزبون:" : "Customer Notes:"}</strong> {order.notes}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Confirm / Edit Agreed Sale Modal */}
      {confirmingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-slate-950 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  {isAr
                    ? `تأكيد وتعديل البيع — ${confirmingOrder.orderNumber}`
                    : `Confirm & Adjust Sale — ${confirmingOrder.orderNumber}`}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isAr
                    ? "عدّل عدد الساريات التي تم الاتفاق عليها فعلياً (ضع 0 لحذف أي موديل لم يُباع)"
                    : "Adjust the actual agreed series count (set to 0 to remove unpurchased models)"}
                </p>
              </div>
              <button
                onClick={() => setConfirmingOrder(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmSaleSubmit} className="p-6 space-y-4">
              <div className="space-y-2.5">
                {editItems.map((it) => (
                  <div
                    key={it.itemId}
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                      it.seriesCount === 0
                        ? "bg-rose-50/60 border-rose-200 opacity-60"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <span className="text-xs font-extrabold bg-slate-900 text-amber-400 px-2 py-0.5 rounded">
                        {it.modelCode}
                      </span>
                      <div className="font-bold text-sm text-slate-900 mt-1">{it.name}</div>
                      <div className="text-xs text-slate-500">
                        {it.seriesCount * it.piecesPerSeries} {isAr ? "قطعة" : "pcs"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateEditItemSeries(it.itemId, it.seriesCount - 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[68px] text-center font-extrabold text-sm">
                        {it.seriesCount} {isAr ? "سارية" : "S"}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateEditItemSeries(it.itemId, it.seriesCount + 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    {isAr
                      ? `المبلغ الإجمالي المتفق عليه (${settings.currencySymbol})`
                      : `Final Agreed Amount (${settings.currencySymbol})`}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    required
                    value={agreedTotal}
                    onChange={(e) => setAgreedTotal(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 font-extrabold text-base text-emerald-700"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    {isAr ? "ملاحظات الإدارة / الشحن" : "Admin / Shipping Notes"}
                  </label>
                  <input
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder={isAr ? "مثال: تم الاتفاق والشحن عبر شركة..." : "Shipping or agreement notes..."}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setConfirmingOrder(null)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-sm text-slate-700 cursor-pointer"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={confirmingSaving}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {confirmingSaving
                    ? isAr
                      ? "جاري التأكيد..."
                      : "Confirming..."
                    : isAr
                    ? "تأكيد إتمام البيع وحسابه بالمبيعات"
                    : "Confirm Sale & Count Revenue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
