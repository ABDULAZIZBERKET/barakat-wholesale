using Barakat.Api.Models;
using Barakat.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db, AuthService authService)
    {
        await db.Database.EnsureCreatedAsync();

        // Safe schema upgrades
        if (db.Database.IsSqlite())
        {
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN LogoUrl TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN LogoDarkUrl TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN WhatsAppChannelUrl TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN CraftsmanshipImageUrl TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN CraftsmanshipImagesJson TEXT NOT NULL DEFAULT '[]';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN IsMaintenanceMode INTEGER NOT NULL DEFAULT 0;"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN MaintenanceMessageAr TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE StoreSettings ADD COLUMN MaintenanceMessageEn TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE AnalyticsEvents ADD COLUMN IpAddress TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE AnalyticsEvents ADD COLUMN Referrer TEXT NOT NULL DEFAULT '';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync("ALTER TABLE Categories ADD COLUMN DefaultSizes TEXT NOT NULL DEFAULT '7 - 8 - 9 - 10';"); } catch { }
        }
        else
        {
            try { await db.Database.ExecuteSqlRawAsync(@"ALTER TABLE ""StoreSettings"" ADD COLUMN IF NOT EXISTS ""IsMaintenanceMode"" boolean NOT NULL DEFAULT false;"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync(@"ALTER TABLE ""StoreSettings"" ADD COLUMN IF NOT EXISTS ""MaintenanceMessageAr"" character varying(400) NOT NULL DEFAULT 'الموقع حالياً تحت التحديث والتطوير — سوف نعود بأقرب وقت ممكن';"); } catch { }
            try { await db.Database.ExecuteSqlRawAsync(@"ALTER TABLE ""StoreSettings"" ADD COLUMN IF NOT EXISTS ""MaintenanceMessageEn"" character varying(400) NOT NULL DEFAULT 'Our website is currently under maintenance — we will be back shortly';"); } catch { }
        }

        // 1. Ensure Admin account exists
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

        // 2. Ensure StoreSettings row exists
        if (!await db.StoreSettings.AnyAsync())
        {
            db.StoreSettings.Add(new StoreSettings
            {
                Id = 1,
                BrandNameAr = "ملبوسات بركات",
                BrandNameEn = "Barakat",
                WhatsAppNumber = "+963944267828",
                CurrencyCode = "USD",
                CurrencySymbol = "$",
                DefaultPiecesPerSeries = 16,
                ShowPricesPublicly = true,
                ShowAnnouncement = true
            });
            await db.SaveChangesAsync();
        }

        // 3. Remove any legacy fake seed analytics events permanently
        var seedEvents = await db.AnalyticsEvents
            .Where(e => e.SessionId.StartsWith("seed-s-"))
            .ToListAsync();
        if (seedEvents.Count > 0)
        {
            db.AnalyticsEvents.RemoveRange(seedEvents);
            await db.SaveChangesAsync();
        }
    }
}
