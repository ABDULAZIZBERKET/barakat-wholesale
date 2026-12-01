"use client";

import React, { useState } from "react";
import { Users, Crown, MessageCircle, Search, Download, Send } from "lucide-react";
import { CustomerCrm } from "@/lib/types";
import { useStore } from "@/context/StoreContext";

interface Props {
  customers: CustomerCrm[];
}

export default function CustomersTab({ customers }: Props) {
  const { lang, settings } = useStore();
  const isAr = lang === "ar";

  const [search, setSearch] = useState("");
  const [vipOnly, setVipOnly] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState(
    isAr
      ? `السلام عليكم {name}، وصلت موديلات شتوية جديدة في ${settings.brandNameAr}! تصفح الكتالوج الجديد الآن وتواصل معنا لحجز سارياتك.`
      : `Hello {name}, new winter wholesale models just arrived at ${settings.brandNameEn}! Check our latest catalog.`
  );

  const filtered = customers.filter((c) => {
    if (vipOnly && !c.isVip) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.customerName.toLowerCase().includes(q) ||
      c.customerPhone.includes(q) ||
      c.companyName.toLowerCase().includes(q) ||
      c.customerCity.toLowerCase().includes(q)
    );
  });

  const vipCount = customers.filter((c) => c.isVip).length;
  const totalSeriesAll = customers.reduce((s, c) => s + c.totalSeriesBought, 0);
  const totalSpentAll = customers.reduce((s, c) => s + c.totalSpent, 0);

  const handleExportCsv = () => {
    const header = "Name,Company,Phone,City,Country,VIP,ConfirmedOrders,SeriesBought,PiecesBought,TotalSpentUSD,LastOrderDate";
    const rows = filtered.map(
      (c) =>
        `"${c.customerName}","${c.companyName}","${c.customerPhone}","${c.customerCity}","${c.customerCountry}",${c.isVip ? "VIP" : "Standard"},${c.confirmedOrdersCount},${c.totalSeriesBought},${c.totalPiecesBought},${c.totalSpent.toFixed(2)},"${c.lastOrderDate.slice(0, 10)}"`
    );
    const csv = "\uFEFF" + [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `barakat-customers-crm-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* CRM Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500">{isAr ? "إجمالي التجار والزبائن" : "Total Buyers"}</div>
          <div className="text-2xl font-black text-slate-950 mt-1">{customers.length}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
            <Crown className="w-3.5 h-3.5 text-amber-500" />
            {isAr ? "زبائن دائمين (VIP)" : "VIP Buyers"}
          </div>
          <div className="text-2xl font-black text-amber-600 mt-1">{vipCount}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500">{isAr ? "إجمالي الساريات المباعة" : "Total Series Sold"}</div>
          <div className="text-2xl font-black text-slate-950 mt-1">
            {totalSeriesAll} <span className="text-xs font-bold text-slate-500">{isAr ? "سارية" : "Series"}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500">{isAr ? "إجمالي المشتريات المؤكدة" : "Confirmed Revenue"}</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {settings.currencySymbol}
            {totalSpentAll.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
        </div>
      </div>

      {/* Quick Broadcast Message Template */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2">
        <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
          <Send className="w-3.5 h-3.5 text-emerald-600" />
          {isAr
            ? "قالب رسالة إبلاغ التجار بالموديلات الجديدة (استخدم {name} لاسم الزبون تلقائياً):"
            : "Quick WhatsApp Broadcast Template (use {name} for customer name):"}
        </label>
        <input
          value={broadcastMsg}
          onChange={(e) => setBroadcastMsg(e.target.value)}
          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? "ابحث باسم التاجر أو المحل أو الرقم..." : "Search buyer, shop, phone..."}
              className="w-full ps-10 pe-4 py-2 rounded-xl bg-white border border-slate-300 text-sm"
            />
          </div>
          <button
            onClick={() => setVipOnly((v) => !v)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
              vipOnly
                ? "bg-amber-500 text-slate-950"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            {isAr ? "زبائن VIP فقط" : "VIP Only"}
          </button>
        </div>

        <button
          onClick={handleExportCsv}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {isAr ? "تصدير الزبائن Excel" : "Export Customers Excel"}
        </button>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-bold text-sm flex flex-col items-center gap-2">
            <Users className="w-8 h-8 text-slate-300" />
            {isAr ? "لا يوجد زبائن مسجلون بعد — يظهرون تلقائياً عند وصول أي طلب" : "No customers yet — they appear automatically from orders"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs">
                <tr>
                  <th className="py-3 px-4 text-start">{isAr ? "التاجر / المحل" : "Buyer / Shop"}</th>
                  <th className="py-3 px-4 text-start">{isAr ? "الهاتف والمدينة" : "Phone & Location"}</th>
                  <th className="py-3 px-4 text-center">{isAr ? "الطلبيات المؤكدة" : "Confirmed Sales"}</th>
                  <th className="py-3 px-4 text-center">{isAr ? "الساريات المشتراة" : "Series Bought"}</th>
                  <th className="py-3 px-4 text-center">{isAr ? "إجمالي المشتريات" : "Total Spent"}</th>
                  <th className="py-3 px-4 text-center">{isAr ? "تواصل سريع" : "Quick Contact"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => {
                  const personalized = broadcastMsg.replace(/\{name\}/g, c.customerName);
                  const waUrl = `https://wa.me/${c.phoneKey}?text=${encodeURIComponent(personalized)}`;
                  return (
                    <tr key={c.phoneKey} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-950">{c.customerName}</span>
                          {c.isVip && (
                            <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                              <Crown className="w-3 h-3" />
                              VIP
                            </span>
                          )}
                        </div>
                        {c.companyName && <div className="text-xs text-slate-500">{c.companyName}</div>}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-bold text-slate-800" dir="ltr">
                          {c.customerPhone}
                        </div>
                        <div className="text-slate-500">
                          {c.customerCity} {c.customerCountry}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-extrabold text-slate-900">{c.confirmedOrdersCount}</span>
                        <span className="text-xs text-slate-400 ms-1">/ {c.totalInquiries}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-extrabold text-amber-700">
                          {c.totalSeriesBought} {isAr ? "سارية" : "S"}
                        </span>
                        <div className="text-[11px] text-slate-400">
                          ({c.totalPiecesBought} {isAr ? "قطعة" : "pcs"})
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-extrabold text-emerald-700">
                        {settings.currencySymbol}
                        {c.totalSpent.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {isAr ? "إرسال جديدنا" : "Message"}
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
