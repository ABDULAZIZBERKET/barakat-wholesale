"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  BarChart3,
  Shirt,
  ClipboardList,
  Tag,
  Settings,
  LogOut,
  Globe,
  ExternalLink,
  Lock,
  RefreshCw,
  Layers,
  Users,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiFetch, getAuthToken, setAuthToken } from "@/lib/api";
import { Category, Coupon, CustomerCrm, DashboardAnalytics, Jacket, WholesaleOrder } from "@/lib/types";
import OverviewTab from "@/components/admin/OverviewTab";
import JacketsTab from "@/components/admin/JacketsTab";
import CategoriesTab from "@/components/admin/CategoriesTab";
import OrdersTab from "@/components/admin/OrdersTab";
import CustomersTab from "@/components/admin/CustomersTab";
import { CouponsTab, SettingsTab } from "@/components/admin/CouponsAndSettingsTab";

type TabKey = "overview" | "jackets" | "categories" | "orders" | "customers" | "coupons" | "settings";

export default function AdminDashboardPage() {
  const { lang, toggleLang, settings } = useStore();
  const isAr = lang === "ar";

  const [authed, setAuthed] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [days, setDays] = useState(14);
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [jackets, setJackets] = useState<Jacket[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<WholesaleOrder[]>([]);
  const [customers, setCustomers] = useState<CustomerCrm[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [aData, jData, cData, oData, custData, cpData] = await Promise.all([
        apiFetch<DashboardAnalytics>(`/api/analytics/dashboard?days=${days}`, {}, true),
        apiFetch<Jacket[]>("/api/jackets?includeInactive=true", {}, true),
        apiFetch<Category[]>("/api/jackets/categories", {}, true),
        apiFetch<WholesaleOrder[]>("/api/orders", {}, true),
        apiFetch<CustomerCrm[]>("/api/orders/customers", {}, true),
        apiFetch<Coupon[]>("/api/coupons", {}, true),
      ]);
      setAnalytics(aData);
      setJackets(jData);
      setCategories(cData);
      setOrders(oData);
      setCustomers(custData);
      setCoupons(cpData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingData(false);
    }
  }, [days]);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiFetch("/api/auth/me", {}, true)
      .then(() => {
        setAuthed(true);
      })
      .catch(() => {
        setAuthToken(null);
        setAuthed(false);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (authed) {
      loadAll();
    }
  }, [authed, loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      const res = await apiFetch<{ token: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      setAuthToken(res.token);
      setAuthed(true);
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : "Login failed");
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setAuthed(false);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-amber-400 font-bold">
        {isAr ? "جاري التحقق..." : "Checking session..."}
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center mx-auto font-extrabold text-2xl shadow-lg">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-950">
              {isAr ? `لوحة تحكم ${settings.brandNameAr}` : `${settings.brandNameEn} Admin Dashboard`}
            </h1>
            <p className="text-xs text-slate-500">
              {isAr ? "تسجيل دخول الإدارة لمتابعة الزوار والجاكيتات والطلبات" : "Sign in to manage jackets, visitors & wholesale orders"}
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold text-center">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700">{isAr ? "اسم المستخدم" : "Username"}</label>
              <input
                required
                autoComplete="off"
                name="barakat_admin_user"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isAr ? "أدخل اسم المستخدم" : "Enter username"}
                className="w-full mt-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">{isAr ? "كلمة المرور" : "Password"}</label>
              <input
                type="password"
                required
                autoComplete="new-password"
                name="barakat_admin_pass"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isAr ? "أدخل كلمة المرور" : "Enter password"}
                className="w-full mt-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 font-extrabold text-sm shadow-lg cursor-pointer"
            >
              {isAr ? "دخول إلى لوحة التحكم" : "Sign In to Dashboard"}
            </button>
          </form>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <Link href="/" className="text-slate-600 hover:text-amber-700 font-bold">
              {isAr ? "← العودة للمتجر" : "← Back to Storefront"}
            </Link>
            <button onClick={toggleLang} className="text-amber-700 font-bold cursor-pointer">
              {isAr ? "English" : "عربي"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { key: TabKey; labelAr: string; labelEn: string; icon: React.ElementType; badge?: number }[] = [
    { key: "overview", labelAr: "الإحصائيات والزوار", labelEn: "Analytics & Overview", icon: BarChart3 },
    {
      key: "jackets",
      labelAr: "الجاكيتات والمخزون",
      labelEn: "Jackets & Stock",
      icon: Shirt,
      badge: analytics?.kpis.lowStockCount || undefined,
    },
    { key: "categories", labelAr: "الأقسام", labelEn: "Categories", icon: Layers },
    {
      key: "orders",
      labelAr: "طلبات الجملة",
      labelEn: "Wholesale Orders",
      icon: ClipboardList,
      badge: analytics?.kpis.newOrdersCount || undefined,
    },
    { key: "customers", labelAr: "دليل الزبائن (CRM)", labelEn: "Buyers CRM", icon: Users },
    { key: "coupons", labelAr: "العروض والكوبونات", labelEn: "Coupons & Offers", icon: Tag },
    { key: "settings", labelAr: "إعدادات المتجر", labelEn: "Store Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#f4f5f7] flex flex-col lg:flex-row">
      {/* Fixed Sidebar (stays locked while main panel scrolls) */}
      <aside className="lg:w-64 lg:h-screen lg:overflow-y-auto bg-slate-950 text-white shrink-0 flex flex-col justify-between no-print">
        <div>
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            {settings.logoUrl && (
              <img src={settings.logoUrl} alt="Logo" className="h-9 max-w-[44px] object-contain rounded-lg" />
            )}
            <div>
              <div className="font-extrabold text-lg text-amber-400">
                {isAr ? settings.brandNameAr : settings.brandNameEn}
              </div>
              <div className="text-[11px] text-slate-400">
                {isAr ? "لوحة تحكم الإدارة" : "Admin Control Panel"}
              </div>
            </div>
          </div>

          <nav className="p-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition cursor-pointer ${
                    active
                      ? "bg-amber-500 text-slate-950 shadow-lg"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {isAr ? item.labelAr : item.labelEn}
                  </span>
                  {item.badge ? (
                    <span
                      className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                        active ? "bg-slate-950 text-amber-400" : "bg-rose-600 text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2">
          {settings.isMaintenanceMode && (
            <button
              onClick={() => setActiveTab("settings")}
              className="w-full py-2 px-3 rounded-xl bg-rose-600 text-white text-[11px] font-extrabold text-center animate-pulse cursor-pointer"
            >
              {isAr ? "⚠ وضع التحديث مفعّل (الموقع معطّل)" : "⚠ Maintenance Mode ON"}
            </button>
          )}
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
          >
            <ExternalLink className="w-4 h-4 text-amber-400" />
            {isAr ? "عرض المتجر المباشر" : "View Live Store"}
          </Link>
          <div className="flex gap-2">
            <button
              onClick={toggleLang}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-amber-400" />
              {isAr ? "EN" : "عربي"}
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {isAr ? "خروج" : "Logout"}
            </button>
          </div>
        </div>
      </aside>

      {/* Independently Scrollable Main Content */}
      <main className="flex-1 lg:h-screen lg:overflow-y-auto p-4 sm:p-6 lg:p-8 w-full">
        <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3 no-print">
          <h1 className="text-2xl font-extrabold text-slate-950">
            {isAr
              ? navItems.find((n) => n.key === activeTab)?.labelAr
              : navItems.find((n) => n.key === activeTab)?.labelEn}
          </h1>
          <button
            onClick={loadAll}
            disabled={loadingData}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`} />
            {isAr ? "تحديث البيانات" : "Refresh"}
          </button>
        </div>

        {activeTab === "overview" && (
          <OverviewTab
            data={analytics}
            days={days}
            onDaysChange={setDays}
            onGoToJackets={() => setActiveTab("jackets")}
            onRefresh={loadAll}
          />
        )}
        {activeTab === "jackets" && (
          <JacketsTab jackets={jackets} categories={categories} onRefresh={loadAll} />
        )}
        {activeTab === "categories" && (
          <CategoriesTab categories={categories} onRefresh={loadAll} />
        )}
        {activeTab === "orders" && <OrdersTab orders={orders} onRefresh={loadAll} />}
        {activeTab === "customers" && <CustomersTab customers={customers} />}
        {activeTab === "coupons" && <CouponsTab coupons={coupons} onRefresh={loadAll} />}
        {activeTab === "settings" && <SettingsTab />}
        </div>
      </main>
    </div>
  );
}
