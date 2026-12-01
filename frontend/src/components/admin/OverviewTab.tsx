"use client";

import React from "react";
import {
  Users,
  MousePointerClick,
  ShoppingCart,
  DollarSign,
  AlertTriangle,
  MessageCircle,
  Package,
  Printer,
  TrendingUp,
  RotateCcw,
  Activity,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import { DashboardAnalytics } from "@/lib/types";
import { useStore } from "@/context/StoreContext";

interface Props {
  data: DashboardAnalytics | null;
  days: number;
  onDaysChange: (d: number) => void;
  onGoToJackets: () => void;
  onRefresh?: () => Promise<void>;
}

export default function OverviewTab({ data, days, onDaysChange, onGoToJackets, onRefresh }: Props) {
  const { lang, settings, showToast } = useStore();
  const isAr = lang === "ar";

  const handleResetDemo = async () => {
    if (
      !confirm(
        isAr
          ? "هل تريد تصفير جميع الزيارات والمشاهدات التجريبية والبدء من الصفر للزوار الحقيقيين فقط؟"
          : "Reset all demo visits and views to start counting real visitors from 0?"
      )
    )
      return;
    await apiFetch("/api/analytics/reset-demo", { method: "POST" }, true);
    showToast(isAr ? "تم تصفير الزيارات التجريبية بنجاح!" : "Demo analytics reset to 0!");
    if (onRefresh) await onRefresh();
  };

  if (!data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-200 animate-pulse" />
        ))}
      </div>
    );
  }

  const { kpis, dailyStats, topRequestedJackets, lowStockJackets } = data;

  const kpiCards = [
    {
      label: isAr ? "إجمالي الزيارات" : "Total Visits",
      value: kpis.totalPageViews.toLocaleString(),
      sub: isAr ? `${kpis.uniqueVisitors} زائر فريد` : `${kpis.uniqueVisitors} unique visitors`,
      icon: Users,
      color: "bg-blue-50 text-blue-700 border-blue-200",
    },
    {
      label: isAr ? "الضغطات على الموديلات" : "Jacket Clicks",
      value: kpis.totalJacketClicks.toLocaleString(),
      sub: isAr ? `${kpis.totalCartAdds} إضافة للسلة` : `${kpis.totalCartAdds} cart adds`,
      icon: MousePointerClick,
      color: "bg-amber-50 text-amber-700 border-amber-200",
    },
    {
      label: isAr ? "طلبات الجملة" : "Wholesale Orders",
      value: kpis.totalOrders.toLocaleString(),
      sub: isAr
        ? `${kpis.newOrdersCount} جديد • ${kpis.totalSeriesOrdered} سارية (${kpis.totalPiecesOrdered} قطعة)`
        : `${kpis.newOrdersCount} new • ${kpis.totalSeriesOrdered} series`,
      icon: ShoppingCart,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      label: isAr ? "إجمالي المبيعات التقديرية" : "Est. Wholesale Revenue",
      value: `${settings.currencySymbol}${kpis.totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
      sub: isAr ? `${kpis.totalWhatsAppClicks} ضغطة واتساب` : `${kpis.totalWhatsAppClicks} WhatsApp clicks`,
      icon: DollarSign,
      color: "bg-purple-50 text-purple-700 border-purple-200",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {isAr ? "ملخص أداء المتجر والزوار" : "Store Performance & Visitor Insights"}
          </h2>
          <p className="text-xs text-slate-500">
            {isAr
              ? "تابع الزوار، الضغطات، وأكثر الجاكيتات طلباً بسهولة في مكان واحد"
              : "Monitor visitors, clicks, and top-requested jacket models in real time"}
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              onClick={() => onDaysChange(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                days === d
                  ? "bg-slate-950 text-amber-400"
                  : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {isAr ? `آخر ${d} يوم` : `Last ${d}d`}
            </button>
          ))}
          <button
            onClick={handleResetDemo}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isAr ? "تصفير التجريبي" : "Reset Demo"}
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {isAr ? "تقرير PDF / طباعة" : "Print / PDF Report"}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-start justify-between gap-3"
            >
              <div>
                <div className="text-xs font-bold text-slate-500">{card.label}</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-950 mt-1.5">
                  {card.value}
                </div>
                <div className="text-xs text-slate-500 mt-1.5 font-medium">{card.sub}</div>
              </div>
              <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Low Stock Alert Banner */}
      {lowStockJackets.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-rose-950 text-sm">
                {isAr
                  ? `تنبيه مخزون: يوجد ${lowStockJackets.length} موديلات قاربت على النفاد!`
                  : `Low Stock Alert: ${lowStockJackets.length} models running low!`}
              </h3>
              <div className="flex flex-wrap gap-2 mt-2">
                {lowStockJackets.map((j) => (
                  <span
                    key={j.id}
                    className="text-xs font-bold bg-white border border-rose-200 text-rose-800 px-2.5 py-1 rounded-lg"
                  >
                    {j.modelCode} ({isAr ? j.nameAr : j.nameEn}):{" "}
                    <strong className="text-rose-600">
                      {j.stockSeries} {isAr ? "سارية" : "series"}
                    </strong>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={onGoToJackets}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shrink-0 cursor-pointer no-print"
          >
            {isAr ? "إدارة المخزون الآن" : "Manage Stock"}
          </button>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Visits & Clicks Area Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-600" />
              {isAr ? "تطور الزيارات والضغطات اليومية" : "Daily Visits & Jacket Clicks"}
            </h3>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-900" />
                {isAr ? "الزيارات" : "Visits"}
              </span>
              <span className="flex items-center gap-1.5 text-amber-700">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                {isAr ? "الضغطات" : "Clicks"}
              </span>
            </div>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyStats}>
                <defs>
                  <linearGradient id="visitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f172a" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="clickGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="visits"
                  name={isAr ? "الزيارات" : "Visits"}
                  stroke="#0f172a"
                  strokeWidth={2.5}
                  fill="url(#visitGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  name={isAr ? "الضغطات" : "Clicks"}
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  fill="url(#clickGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Requested Bar Chart */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <h3 className="font-extrabold text-slate-900 text-sm mb-4 flex items-center gap-2">
            <Package className="w-4 h-4 text-amber-600" />
            {isAr ? "أكثر الموديلات طلباً (بالسارية)" : "Most Requested Models (Series)"}
          </h3>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topRequestedJackets} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="modelCode" tick={{ fontSize: 11, fontWeight: 700 }} width={68} />
                <Tooltip />
                <Bar
                  dataKey="orderedSeriesCount"
                  name={isAr ? "ساريات مطلوبة" : "Ordered Series"}
                  fill="#d97706"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Performing Models Detailed Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            {isAr ? "تفاصيل التفاعل على أكثر الموديلات مشاهدة وطلباً" : "Top Models Engagement Breakdown"}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs">
              <tr>
                <th className="py-3 px-4 text-start">{isAr ? "رقم الموديل" : "Model"}</th>
                <th className="py-3 px-4 text-start">{isAr ? "اسم الجاكيت" : "Jacket Name"}</th>
                <th className="py-3 px-4 text-center">{isAr ? "المشاهدات" : "Views"}</th>
                <th className="py-3 px-4 text-center">{isAr ? "الضغطات" : "Clicks"}</th>
                <th className="py-3 px-4 text-center">{isAr ? "إضافة للسلة" : "Cart Adds"}</th>
                <th className="py-3 px-4 text-center">{isAr ? "ساريات مطلوبة" : "Ordered Series"}</th>
                <th className="py-3 px-4 text-center">{isAr ? "المخزون المتبقي" : "Stock"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topRequestedJackets.map((j) => (
                <tr key={j.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-extrabold text-slate-950">{j.modelCode}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    {isAr ? j.nameAr : j.nameEn}
                  </td>
                  <td className="py-3 px-4 text-center font-medium">{j.viewsCount}</td>
                  <td className="py-3 px-4 text-center font-bold text-amber-700">{j.clicksCount}</td>
                  <td className="py-3 px-4 text-center font-medium">{j.cartAddsCount}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="bg-emerald-100 text-emerald-800 font-extrabold px-2.5 py-0.5 rounded-full text-xs">
                      {j.orderedSeriesCount} {isAr ? "سارية" : "S"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center font-bold">
                    {j.stockSeries} {isAr ? "سارية" : "S"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* Live Recent Visitors & Events Log */}
      {data.recentVisitors && data.recentVisitors.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              {isAr ? "سجل آخر الزوار والتفاعلات المسجلة بقاعدة البيانات" : "Live Database Visitor & Activity Log"}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="py-2.5 px-4 text-start">{isAr ? "الحدث" : "Event"}</th>
                  <th className="py-2.5 px-4 text-start">{isAr ? "الصفحة / الموديل" : "Path / Model"}</th>
                  <th className="py-2.5 px-4 text-center">{isAr ? "الجهاز" : "Device"}</th>
                  <th className="py-2.5 px-4 text-center">IP</th>
                  <th className="py-2.5 px-4 text-end">{isAr ? "الوقت" : "Time"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentVisitors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-bold text-slate-900">{v.eventType}</td>
                    <td className="py-2.5 px-4 text-slate-600" dir="ltr">{v.path}</td>
                    <td className="py-2.5 px-4 text-center font-semibold">{v.deviceType}</td>
                    <td className="py-2.5 px-4 text-center text-slate-500" dir="ltr">{v.ipAddress || "—"}</td>
                    <td className="py-2.5 px-4 text-end text-slate-500">
                      {new Date(v.createdAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
