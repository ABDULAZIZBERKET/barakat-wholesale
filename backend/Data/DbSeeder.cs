using System.Text.Json;
using Barakat.Api.Models;
using Barakat.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db, AuthService authService)
    {
        await db.Database.EnsureCreatedAsync();

        // Safe schema upgrade for existing local SQLite databases
        if (db.Database.IsSqlite())
        {
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN LogoUrl TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN LogoDarkUrl TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN WhatsAppChannelUrl TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN CraftsmanshipImageUrl TEXT NOT NULL DEFAULT 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1400&q=85';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN CraftsmanshipImagesJson TEXT NOT NULL DEFAULT '[]';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE AnalyticsEvents ADD COLUMN IpAddress TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE AnalyticsEvents ADD COLUMN Referrer TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE Categories ADD COLUMN DefaultSizes TEXT NOT NULL DEFAULT '46 - 48 - 50 - 52 - 54';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN IsMaintenanceMode INTEGER NOT NULL DEFAULT 0;"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN MaintenanceMessageAr TEXT NOT NULL DEFAULT 'الموقع حالياً تحت التحديث والتطوير — سوف نعود بأقرب وقت ممكن';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN MaintenanceMessageEn TEXT NOT NULL DEFAULT 'Our website is currently under maintenance — we will be back shortly';"); } catch { }
            // Sync any existing jackets that have empty or old default sizes to their category's real DefaultSizes
            try
            {
                await db.Database.ExecuteSqlRawAsync(@"
                    UPDATE Jackets
                    SET SizesRange = (SELECT DefaultSizes FROM Categories WHERE Categories.Id = Jackets.CategoryId)
                    WHERE (SizesRange = '' OR SizesRange = '46 - 48 - 50 - 52 - 54' OR SizesRange = '48 - 50 - 52 - 54 - 56')
                      AND EXISTS (SELECT 1 FROM Categories WHERE Categories.Id = Jackets.CategoryId AND DefaultSizes != '');
                ");
            }
            catch { }
        }
        else
        {
            // Safe schema upgrade for existing PostgreSQL (Neon) databases
            try { await db.Database.ExecuteSqlRawAsync(@"ALTER TABLE ""StoreSettings"" ADD COLUMN IF NOT EXISTS ""IsMaintenanceMode"" boolean NOT NULL DEFAULT false;"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync(@"ALTER TABLE ""StoreSettings"" ADD COLUMN IF NOT EXISTS ""MaintenanceMessageAr"" character varying(400) NOT NULL DEFAULT 'الموقع حالياً تحت التحديث والتطوير — سوف نعود بأقرب وقت ممكن';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync(@"ALTER TABLE ""StoreSettings"" ADD COLUMN IF NOT EXISTS ""MaintenanceMessageEn"" character varying(400) NOT NULL DEFAULT 'Our website is currently under maintenance — we will be back shortly';"); } catch { }
        }

        // 1. Admin User
        if (!await db.AdminUsers.AnyAsync())
        {
            var admin = new AdminUser
            {
                Username = "admin",
                FullName = "إدارة ملبوسات بركات",
                Role = "Admin"
            };
            admin.PasswordHash = authService.HashPassword(admin, "Barakat2026!");
            db.AdminUsers.Add(admin);
            await db.SaveChangesAsync();
        }

        // 2. Store Settings
        if (!await db.StoreSettings.AnyAsync())
        {
            db.StoreSettings.Add(new StoreSettings
            {
                Id = 1,
                BrandNameAr = "ملبوسات بركات",
                BrandNameEn = "Barakat",
                TaglineAr = "تشكيلة الجاكيتات الشتوية الفاخرة للبيع بالجملة — ساريات 16 قطعة",
                TaglineEn = "Luxury Wholesale Winter Jackets — 16-Piece Series",
                WhatsAppNumber = "+905368546310",
                CurrencyCode = "USD",
                CurrencySymbol = "$",
                DefaultPiecesPerSeries = 16,
                ShowPricesPublicly = true,
                ShowAnnouncement = true,
                AnnouncementAr = "تشكيلة شتاء 2026 متوفرة الآن بالجملة — كل سارية 16 قطعة مع شحن سريع لجميع الدول",
                AnnouncementEn = "Winter 2026 Wholesale Collection Live Now — 16 Pieces per Series with Worldwide Shipping",
                AddressAr = "إسطنبول، تركيا — مركز ملبوسات بركات للجملة",
                AddressEn = "Istanbul, Turkey — Barakat Wholesale Center"
            });
            await db.SaveChangesAsync();
        }

        // 3. Categories
        if (!await db.Categories.AnyAsync())
        {
            var categories = new List<Category>
            {
                new() { NameAr = "جاكيتات بافر منفوخة", NameEn = "Puffer Jackets", Slug = "puffer", DisplayOrder = 1 },
                new() { NameAr = "معاطف شتوية طويلة", NameEn = "Long Winter Coats", Slug = "long-coats", DisplayOrder = 2 },
                new() { NameAr = "جاكيتات باركا مبطنة", NameEn = "Fur-Lined Parkas", Slug = "parkas", DisplayOrder = 3 },
                new() { NameAr = "جاكيتات جلد شتوي", NameEn = "Winter Leather Jackets", Slug = "leather", DisplayOrder = 4 },
                new() { NameAr = "جاكيتات صوف وكشمير", NameEn = "Wool & Cashmere", Slug = "wool", DisplayOrder = 5 }
            };
            db.Categories.AddRange(categories);
            await db.SaveChangesAsync();
        }

        // 4. Sample Winter Jackets (each series = 16 pcs)
        if (!await db.Jackets.AnyAsync())
        {
            var cats = await db.Categories.ToDictionaryAsync(c => c.Slug, c => c.Id);
            var jsonOpts = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

            var jackets = new List<Jacket>
            {
                new()
                {
                    ModelCode = "BRK-101",
                    NameAr = "جاكيت بافر ألبين مقاوم للماء",
                    NameEn = "Alpine Waterproof Puffer Jacket",
                    DescriptionAr = "جاكيت شتوي منفوخ بحشوة حرارية فائقة الدفء ومقاوم للمطر والرياح، تصميم عصري مثالي لموسم الشتاء.",
                    DescriptionEn = "Thermal insulated winter puffer jacket, windproof and water-resistant with a sleek modern silhouette.",
                    CategoryId = cats["puffer"],
                    PiecesPerSeries = 16,
                    PricePerPiece = 24.50m,
                    DiscountPercent = 10,
                    StockSeries = 28,
                    LowStockThreshold = 6,
                    SizesRange = "S - M - L - XL - XXL",
                    ColorsJson = JsonSerializer.Serialize(new[] {
                        new { nameAr = "أسود فحمي", nameEn = "Obsidian Black", hex = "#111827" },
                        new { nameAr = "كحلي ليلي", nameEn = "Midnight Navy", hex = "#1e3a5f" },
                        new { nameAr = "زيتي شتوي", nameEn = "Winter Olive", hex = "#3f4f3c" }
                    }, jsonOpts),
                    ImagesJson = JsonSerializer.Serialize(new[] {
                        "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85",
                        "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=900&q=85"
                    }),
                    FabricAr = "بوليستر مقاوم للماء + حشوة فايبر حراري 350غ",
                    FabricEn = "Waterproof Polyester + 350g Thermal Fiber Fill",
                    Season = "Winter 2026",
                    IsFeatured = true,
                    IsNewArrival = true,
                    ViewsCount = 412,
                    ClicksCount = 198,
                    CartAddsCount = 64,
                    OrderedSeriesCount = 22
                },
                new()
                {
                    ModelCode = "BRK-102",
                    NameAr = "باركا أركتيك بياقة فرو فاخرة",
                    NameEn = "Arctic Fur-Trimmed Heavy Parka",
                    DescriptionAr = "معطف باركا شتوي ثقيل مبطن بالكامل بالفرو الناعم لحماية قصوى في درجات الحرارة المنخفضة جداً.",
                    DescriptionEn = "Heavyweight winter parka with plush thermal lining and detachable luxury faux-fur hood.",
                    CategoryId = cats["parkas"],
                    PiecesPerSeries = 16,
                    PricePerPiece = 32.00m,
                    DiscountPercent = 0,
                    StockSeries = 4, // Low stock alert demo!
                    LowStockThreshold = 6,
                    SizesRange = "M - L - XL - XXL - 3XL",
                    ColorsJson = JsonSerializer.Serialize(new[] {
                        new { nameAr = "كاكي رملي", nameEn = "Desert Khaki", hex = "#8b7355" },
                        new { nameAr = "أسود ملكي", nameEn = "Jet Black", hex = "#0f172a" },
                        new { nameAr = "عنابي داكن", nameEn = "Deep Burgundy", hex = "#5c1a2a" }
                    }, jsonOpts),
                    ImagesJson = JsonSerializer.Serialize(new[] {
                        "https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=900&q=85",
                        "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85"
                    }),
                    FabricAr = "قطن معالج ضد الثلج + بطانة فرو حراري",
                    FabricEn = "Snow-Resistant Cotton Blend + Thermal Fur Lining",
                    Season = "Winter 2026",
                    IsFeatured = true,
                    IsNewArrival = true,
                    ViewsCount = 528,
                    ClicksCount = 264,
                    CartAddsCount = 89,
                    OrderedSeriesCount = 35
                },
                new()
                {
                    ModelCode = "BRK-103",
                    NameAr = "معطف جوخ كلاسيك إسطنبولي",
                    NameEn = "Istanbul Classic Wool Overcoat",
                    DescriptionAr = "معطف صوف فاخر بقصة رسمية أنيقة ومبطن بالساتان المبطن، مناسب للأسواق الخليجية والأوروبية.",
                    DescriptionEn = "Tailored luxury wool overcoat with quilted satin interior lining, built for elegance and warmth.",
                    CategoryId = cats["wool"],
                    PiecesPerSeries = 16,
                    PricePerPiece = 36.00m,
                    DiscountPercent = 5,
                    StockSeries = 19,
                    LowStockThreshold = 5,
                    SizesRange = "S - M - L - XL - XXL",
                    ColorsJson = JsonSerializer.Serialize(new[] {
                        new { nameAr = "جملي كلاسيكي", nameEn = "Classic Camel", hex = "#b88a58" },
                        new { nameAr = "رمادي فحمي", nameEn = "Charcoal Grey", hex = "#374151" },
                        new { nameAr = "أسود", nameEn = "Black", hex = "#111827" }
                    }, jsonOpts),
                    ImagesJson = JsonSerializer.Serialize(new[] {
                        "https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=900&q=85"
                    }),
                    FabricAr = "70% صوف تركي فاخر + 30% كشمير صناعي",
                    FabricEn = "70% Premium Turkish Wool + 30% Cashmere Blend",
                    Season = "Winter 2026",
                    IsFeatured = true,
                    IsNewArrival = false,
                    ViewsCount = 340,
                    ClicksCount = 152,
                    CartAddsCount = 47,
                    OrderedSeriesCount = 18
                },
                new()
                {
                    ModelCode = "BRK-104",
                    NameAr = "جاكيت جلد شتوي مبطن شيربا",
                    NameEn = "Sherpa-Lined Winter Leather Jacket",
                    DescriptionAr = "جاكيت جلد عالي الجودة بياقة وبطانة شيربا دافئة، يجمع بين المتانة والمظهر الشبابي الفاخر.",
                    DescriptionEn = "Premium faux-leather winter jacket with warm sherpa collar and fleece interior.",
                    CategoryId = cats["leather"],
                    PiecesPerSeries = 16,
                    PricePerPiece = 28.00m,
                    DiscountPercent = 0,
                    StockSeries = 3, // Low stock alert demo!
                    LowStockThreshold = 5,
                    SizesRange = "S - M - L - XL - XXL",
                    ColorsJson = JsonSerializer.Serialize(new[] {
                        new { nameAr = "بني شوكولا", nameEn = "Espresso Brown", hex = "#4a2e1b" },
                        new { nameAr = "أسود مطفي", nameEn = "Matte Black", hex = "#18181b" }
                    }, jsonOpts),
                    ImagesJson = JsonSerializer.Serialize(new[] {
                        "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=900&q=85"
                    }),
                    FabricAr = "جلد PU درجة أولى + بطانة شيربا صوفي",
                    FabricEn = "Grade-A PU Leather + Sherpa Fleece Lining",
                    Season = "Winter 2026",
                    IsFeatured = true,
                    IsNewArrival = true,
                    ViewsCount = 485,
                    ClicksCount = 221,
                    CartAddsCount = 72,
                    OrderedSeriesCount = 27
                },
                new()
                {
                    ModelCode = "BRK-105",
                    NameAr = "معطف شتوي طويل مبطن للبرد القارس",
                    NameEn = "Nordic Maxi Quilted Winter Coat",
                    DescriptionAr = "معطف طويل بتصميم مبطن انسيابي يحمي الجسم بالكامل من الرياح والبرد القارس، مبيع ممتاز بالجملة.",
                    DescriptionEn = "Full-length quilted winter coat engineered for sub-zero temperatures with a refined silhouette.",
                    CategoryId = cats["long-coats"],
                    PiecesPerSeries = 16,
                    PricePerPiece = 29.50m,
                    DiscountPercent = 15,
                    StockSeries = 24,
                    LowStockThreshold = 5,
                    SizesRange = "S - M - L - XL - XXL",
                    ColorsJson = JsonSerializer.Serialize(new[] {
                        new { nameAr = "كريمي ثلجي", nameEn = "Snow Cream", hex = "#e5dfd3" },
                        new { nameAr = "أسود", nameEn = "Black", hex = "#111827" },
                        new { nameAr = "موكا دافئ", nameEn = "Warm Mocha", hex = "#6f5341" }
                    }, jsonOpts),
                    ImagesJson = JsonSerializer.Serialize(new[] {
                        "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=85"
                    }),
                    FabricAr = "نايلون مطفي ضد الماء + حشوة داون صناعي",
                    FabricEn = "Matte Water-Repellent Nylon + Faux-Down Insulation",
                    Season = "Winter 2026",
                    IsFeatured = false,
                    IsNewArrival = true,
                    ViewsCount = 295,
                    ClicksCount = 131,
                    CartAddsCount = 41,
                    OrderedSeriesCount = 14
                },
                new()
                {
                    ModelCode = "BRK-106",
                    NameAr = "جاكيت بافر رياضي خفيف بغطاء رأس",
                    NameEn = "Urban Matte Hooded Puffer",
                    DescriptionAr = "جاكيت شبابي خفيف الوزن عالي الدفء مع سحابات معدنية مقاومة للصدأ وجيوب داخلية.",
                    DescriptionEn = "Lightweight high-warmth urban puffer with heavy-duty zippers and hidden thermal pockets.",
                    CategoryId = cats["puffer"],
                    PiecesPerSeries = 16,
                    PricePerPiece = 21.00m,
                    DiscountPercent = 0,
                    StockSeries = 42,
                    LowStockThreshold = 8,
                    SizesRange = "S - M - L - XL - XXL",
                    ColorsJson = JsonSerializer.Serialize(new[] {
                        new { nameAr = "رمادي جليدي", nameEn = "Glacier Grey", hex = "#64748b" },
                        new { nameAr = "أسود", nameEn = "Black", hex = "#0f172a" },
                        new { nameAr = "أزرق فولاذي", nameEn = "Steel Blue", hex = "#334155" }
                    }, jsonOpts),
                    ImagesJson = JsonSerializer.Serialize(new[] {
                        "https://images.unsplash.com/photo-1578932750294-f5075e85f44a?auto=format&fit=crop&w=900&q=85"
                    }),
                    FabricAr = "ميكروفايبر معالج + حشوة حرارية خفيفة",
                    FabricEn = "Treated Microfiber + Lightweight Thermal Fill",
                    Season = "Winter 2026",
                    IsFeatured = false,
                    IsNewArrival = true,
                    ViewsCount = 260,
                    ClicksCount = 114,
                    CartAddsCount = 36,
                    OrderedSeriesCount = 16
                }
            };

            db.Jackets.AddRange(jackets);
            await db.SaveChangesAsync();
        }

        // 5. Coupons
        if (!await db.PromotionCoupons.AnyAsync())
        {
            db.PromotionCoupons.AddRange(
                new PromotionCoupon
                {
                    Code = "BARAKAT10",
                    TitleAr = "خصم 10% لطلبات الجملة فوق 5 ساريات",
                    TitleEn = "10% Off Wholesale Orders of 5+ Series",
                    DiscountType = "Percent",
                    DiscountValue = 10,
                    MinSeries = 5,
                    IsActive = true,
                    ExpiresAt = DateTime.UtcNow.AddMonths(4),
                    UsageCount = 7
                },
                new PromotionCoupon
                {
                    Code = "WINTER100",
                    TitleAr = "خصم 100$ فوري للطلبات فوق 10 ساريات",
                    TitleEn = "$100 Instant Off for 10+ Series",
                    DiscountType = "Fixed",
                    DiscountValue = 100,
                    MinSeries = 10,
                    IsActive = true,
                    ExpiresAt = DateTime.UtcNow.AddMonths(3),
                    UsageCount = 3
                }
            );
            await db.SaveChangesAsync();
        }

        // 6. Sample Wholesale Orders (only if sample jackets still exist)
        if (!await db.WholesaleOrders.AnyAsync())
        {
            var j1 = await db.Jackets.FirstOrDefaultAsync(j => j.ModelCode == "BRK-101");
            var j2 = await db.Jackets.FirstOrDefaultAsync(j => j.ModelCode == "BRK-102");
            var j4 = await db.Jackets.FirstOrDefaultAsync(j => j.ModelCode == "BRK-104");

            if (j1 != null && j2 != null && j4 != null)
            {

            var orders = new List<WholesaleOrder>
            {
                new()
                {
                    OrderNumber = "BRK-2026-1001",
                    CustomerName = "أحمد المنصور",
                    CustomerPhone = "+962791234567",
                    CustomerCity = "عمّان",
                    CustomerCountry = "الأردن",
                    CompanyName = "متاجر المنصور للألبسة",
                    Status = "Completed",
                    TotalSeries = 8,
                    TotalPieces = 128,
                    SubtotalAmount = 3424m,
                    DiscountAmount = 0m,
                    TotalAmount = 3424m,
                    Source = "CartWhatsApp",
                    CreatedAt = DateTime.UtcNow.AddDays(-5),
                    Items = new List<WholesaleOrderItem>
                    {
                        new() { JacketId = j1.Id, ModelCode = j1.ModelCode, JacketNameAr = j1.NameAr, JacketNameEn = j1.NameEn, SelectedColor = "أسود فحمي", SeriesCount = 5, PiecesPerSeries = 16, TotalPieces = 80, UnitPricePerPiece = 22.05m, LineTotal = 1764m },
                        new() { JacketId = j2.Id, ModelCode = j2.ModelCode, JacketNameAr = j2.NameAr, JacketNameEn = j2.NameEn, SelectedColor = "كاكي رملي", SeriesCount = 3, PiecesPerSeries = 16, TotalPieces = 48, UnitPricePerPiece = 32.00m, LineTotal = 1536m }
                    }
                },
                new()
                {
                    OrderNumber = "BRK-2026-1002",
                    CustomerName = "خالد العتيبي",
                    CustomerPhone = "+966551122334",
                    CustomerCity = "الرياض",
                    CustomerCountry = "السعودية",
                    CompanyName = "مؤسسة الأناقة الشتوية",
                    Status = "Preparing",
                    CouponCode = "BARAKAT10",
                    TotalSeries = 10,
                    TotalPieces = 160,
                    SubtotalAmount = 4800m,
                    DiscountAmount = 480m,
                    TotalAmount = 4320m,
                    Source = "CartWhatsApp",
                    CreatedAt = DateTime.UtcNow.AddDays(-2),
                    Items = new List<WholesaleOrderItem>
                    {
                        new() { JacketId = j2.Id, ModelCode = j2.ModelCode, JacketNameAr = j2.NameAr, JacketNameEn = j2.NameEn, SelectedColor = "أسود ملكي", SeriesCount = 6, PiecesPerSeries = 16, TotalPieces = 96, UnitPricePerPiece = 32.00m, LineTotal = 3072m },
                        new() { JacketId = j4.Id, ModelCode = j4.ModelCode, JacketNameAr = j4.NameAr, JacketNameEn = j4.NameEn, SelectedColor = "بني شوكولا", SeriesCount = 4, PiecesPerSeries = 16, TotalPieces = 64, UnitPricePerPiece = 28.00m, LineTotal = 1792m }
                    }
                },
                new()
                {
                    OrderNumber = "BRK-2026-1003",
                    CustomerName = "محمود الحسن",
                    CustomerPhone = "+9647701234567",
                    CustomerCity = "أربيل",
                    CustomerCountry = "العراق",
                    CompanyName = "برج الشمال للتجارة",
                    Status = "New",
                    TotalSeries = 4,
                    TotalPieces = 64,
                    SubtotalAmount = 1411.20m,
                    DiscountAmount = 0m,
                    TotalAmount = 1411.20m,
                    Source = "CartWhatsApp",
                    Notes = "يرجى التواصل لتأكيد الشحن إلى أربيل",
                    CreatedAt = DateTime.UtcNow.AddHours(-6),
                    Items = new List<WholesaleOrderItem>
                    {
                        new() { JacketId = j1.Id, ModelCode = j1.ModelCode, JacketNameAr = j1.NameAr, JacketNameEn = j1.NameEn, SelectedColor = "كحلي ليلي", SeriesCount = 4, PiecesPerSeries = 16, TotalPieces = 64, UnitPricePerPiece = 22.05m, LineTotal = 1411.20m }
                    }
                }
            };
            db.WholesaleOrders.AddRange(orders);
            await db.SaveChangesAsync();
            }
        }

        // 7. Sample 14-day Analytics Events for rich initial dashboard charts
        if (!await db.AnalyticsEvents.AnyAsync())
        {
            var jacketIds = await db.Jackets.Select(j => j.Id).ToListAsync();
            var rng = new Random(42);
            var events = new List<AnalyticsEvent>();

            for (int dayOffset = 13; dayOffset >= 0; dayOffset--)
            {
                var baseDate = DateTime.UtcNow.Date.AddDays(-dayOffset);
                int visitsToday = rng.Next(35, 85);
                for (int i = 0; i < visitsToday; i++)
                {
                    var sessionId = $"seed-s-{dayOffset}-{i / 2}";
                    var ts = baseDate.AddHours(rng.Next(8, 23)).AddMinutes(rng.Next(0, 59));
                    var device = rng.NextDouble() > 0.35 ? "Mobile" : "Desktop";
                    events.Add(new AnalyticsEvent
                    {
                        EventType = "PageView",
                        SessionId = sessionId,
                        Path = "/",
                        DeviceType = device,
                        CreatedAt = ts
                    });

                    if (rng.NextDouble() > 0.45 && jacketIds.Count > 0)
                    {
                        var jId = jacketIds[rng.Next(jacketIds.Count)];
                        events.Add(new AnalyticsEvent
                        {
                            EventType = "JacketClick",
                            JacketId = jId,
                            SessionId = sessionId,
                            Path = $"/jackets/{jId}",
                            DeviceType = device,
                            CreatedAt = ts.AddSeconds(15)
                        });

                        if (rng.NextDouble() > 0.72)
                        {
                            events.Add(new AnalyticsEvent
                            {
                                EventType = "AddToCart",
                                JacketId = jId,
                                SessionId = sessionId,
                                Path = "/cart",
                                DeviceType = device,
                                CreatedAt = ts.AddSeconds(45)
                            });
                        }

                        if (rng.NextDouble() > 0.85)
                        {
                            events.Add(new AnalyticsEvent
                            {
                                EventType = "WhatsAppClick",
                                JacketId = jId,
                                SessionId = sessionId,
                                Path = "/cart",
                                DeviceType = device,
                                CreatedAt = ts.AddSeconds(90)
                            });
                        }
                    }
                }
            }

            db.AnalyticsEvents.AddRange(events);
            await db.SaveChangesAsync();
        }
    }
}
