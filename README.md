# ملبوسات بركات | Barakat Wholesale Winter Jackets

موقع متكامل لبيع الجاكيتات الشتوية بالجملة بنظام **السارية (16 قطعة)** مع لوحة تحكم شاملة للإحصائيات وإدارة المخزون والطلبات.

## التقنيات المستخدمة
- **Backend**: C# .NET 9 Web API + Entity Framework Core + SQLite + JWT + Swagger (`http://localhost:5050`)
- **Frontend**: Next.js 15 (React + TypeScript) + Tailwind CSS + Recharts (`http://localhost:3000`)

## طريقة التشغيل

### 1. تشغيل الباك اند (.NET 9 REST API)
```powershell
cd backend
dotnet run
```
- رابط Swagger لاختبار الـ API: `http://localhost:5050/swagger`

### 2. تشغيل الواجهة الأمامية (Next.js)
```powershell
cd frontend
npm run dev
```
- رابط المتجر: `http://localhost:3000`
- رابط لوحة تحكم الإدارة (الداشبورد): `http://localhost:3000/admin`

## بيانات الدخول الافتراضية للداشبورد
- **اسم المستخدم**: `admin`
- **كلمة المرور**: `Barakat2026!`
*(يمكنك تغيير كلمة المرور ورقم الواتساب وإعدادات المتجر مباشرة من تبويب **إعدادات المتجر** داخل الداشبورد)*
