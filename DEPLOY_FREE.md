# دليل النشر المجاني 100% بدون بطاقة بنكية (ملبوسات بركات)

المشروع الآن جاهز بالكامل للرفع أونلاين مجاناً للأبد باستخدام:
- **الواجهة الأمامية (Next.js)** ← [Vercel](https://vercel.com)
- **الباك اند (.NET 9 API)** ← [Render](https://render.com)
- **قاعدة البيانات الدائمة (PostgreSQL)** ← [Neon](https://neon.tech)
- **تخزين الصور الدائم** ← [Cloudinary](https://cloudinary.com)

---

## الخطوة 1: رفع المشروع على GitHub
1. أنشئ مستودع جديد (Private أو Public) على [GitHub](https://github.com) باسم `barakat-wholesale`.
2. افتح PowerShell داخل مجلد المشروع `C:\Users\abdulaziz\Desktop\BarakatWholesale` ونفّذ:
   ```powershell
   git init
   git add .
   git commit -m "Initial Barakat Wholesale release"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/barakat-wholesale.git
   git push -u origin main
   ```

---

## الخطوة 2: إنشاء قاعدة بيانات مجانية دائمة على Neon
1. سجّل دخول بـ GitHub على [neon.tech](https://neon.tech) وأنشئ مشروع جديد باسم `barakat-db`.
2. انسخ رابط الاتصال (**Connection String**) — بيكون شكله:
   `postgresql://neondb_owner:...@ep-...neon.tech/neondb?sslmode=require`

---

## الخطوة 3: إنشاء حساب صور مجاني على Cloudinary
1. أنشئ حساب مجاني على [cloudinary.com](https://cloudinary.com) (بدون بطاقة بنكية — يعطيك 25GB مجاناً).
2. من الصفحة الرئيسية للداشبورد انسخ 3 قيم:
   - `Cloud Name`
   - `API Key`
   - `API Secret`

---

## الخطوة 4: نشر الباك اند (.NET 9) على Render
1. سجّل دخول بـ GitHub على [render.com](https://render.com).
2. اضغط **New +** ← **Web Service** ← اختر مستودع `barakat-wholesale`.
3. اضبط الإعدادات التالية:
   - **Root Directory**: `backend`
   - **Runtime**: `Docker`
   - **Instance Type**: `Free`
4. في قسم **Environment Variables** أضف المتغيرات التالية:
   - `DATABASE_URL` = رابط Neon اللي نسخته بالخطوة 2
   - `CLOUDINARY_CLOUD_NAME` = اسم حساب Cloudinary
   - `CLOUDINARY_API_KEY` = مفتاح API من Cloudinary
   - `CLOUDINARY_API_SECRET` = الرمز السري من Cloudinary
   - `ALLOWED_ORIGINS` = `https://barakat-wholesale.vercel.app` *(عدّله لرابط Vercel الفعلي بعد الخطوة 5)*
   - `Jwt__Key` = أي نص سري طويل عشوائي (32 حرف فأكثر)
5. اضغط **Create Web Service** وانتظر ~3 دقائق — رح يعطيك رابط مثل: `https://barakat-api.onrender.com`!

---

## الخطوة 5: نشر الواجهة الأمامية (Next.js) على Vercel
1. سجّل دخول بـ GitHub على [vercel.com](https://vercel.com).
2. اضغط **Add New Project** ← اختر `barakat-wholesale`.
3. اضبط:
   - **Root Directory**: `frontend`
   - **Environment Variables**:
     - `NEXT_PUBLIC_API_URL` = `https://barakat-api.onrender.com` *(رابط Render من الخطوة 4)*
4. اضغط **Deploy** — خلال دقيقة واحدة موقعك بيصير أونلاين مع `HTTPS` مجاني!
5. ارجع لـ Render وعدّل `ALLOWED_ORIGINS` ليطابق رابط موقعك على Vercel بالضبط.

---

## الخطوة 6 (اختيارية وممتازة): منع نوم Render
سجّل مجاناً على [uptimerobot.com](https://uptimerobot.com) وأضف Monitor من نوع `HTTP(s)` على الرابط:
`https://barakat-api.onrender.com/api/settings`
كل **10 دقائق** — هيك الباك اند بيظل صاحي وسريع طول اليوم!
