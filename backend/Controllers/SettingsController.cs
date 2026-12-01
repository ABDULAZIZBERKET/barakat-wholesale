using System.Text;
using System.Text.Json;
using Barakat.Api.Data;
using Barakat.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Controllers;

public class FullBackupDto
{
    public DateTime ExportedAt { get; set; } = DateTime.UtcNow;
    public StoreSettings? Settings { get; set; }
    public List<Category> Categories { get; set; } = new();
    public List<Jacket> Jackets { get; set; } = new();
    public List<PromotionCoupon> Coupons { get; set; } = new();
    public List<WholesaleOrder> Orders { get; set; } = new();
}

[ApiController]
[Route("api/[controller]")]
public class SettingsController : ControllerBase
{
    private readonly AppDbContext _db;

    public SettingsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var settings = await _db.StoreSettings.FirstOrDefaultAsync();
        if (settings == null)
        {
            settings = new StoreSettings();
            _db.StoreSettings.Add(settings);
            await _db.SaveChangesAsync();
        }
        return Ok(settings);
    }

    [Authorize]
    [HttpPut]
    public async Task<IActionResult> Update([FromBody] StoreSettings updated)
    {
        var settings = await _db.StoreSettings.FirstOrDefaultAsync();
        if (settings == null)
        {
            settings = new StoreSettings { Id = 1 };
            _db.StoreSettings.Add(settings);
        }

        settings.BrandNameAr = updated.BrandNameAr;
        settings.BrandNameEn = updated.BrandNameEn;
        settings.LogoUrl = updated.LogoUrl ?? "";
        settings.LogoDarkUrl = updated.LogoDarkUrl ?? "";
        settings.TaglineAr = updated.TaglineAr;
        settings.TaglineEn = updated.TaglineEn;
        settings.WhatsAppNumber = updated.WhatsAppNumber;
        settings.CurrencyCode = updated.CurrencyCode;
        settings.CurrencySymbol = updated.CurrencySymbol;
        settings.DefaultPiecesPerSeries = updated.DefaultPiecesPerSeries > 0 ? updated.DefaultPiecesPerSeries : 16;
        settings.ShowPricesPublicly = updated.ShowPricesPublicly;
        settings.ShowAnnouncement = updated.ShowAnnouncement;
        settings.AnnouncementAr = updated.AnnouncementAr;
        settings.AnnouncementEn = updated.AnnouncementEn;
        settings.AddressAr = updated.AddressAr;
        settings.AddressEn = updated.AddressEn;
        settings.InstagramUrl = updated.InstagramUrl ?? "";
        settings.FacebookUrl = updated.FacebookUrl ?? "";
        settings.WhatsAppChannelUrl = updated.WhatsAppChannelUrl ?? "";
        settings.CraftsmanshipImageUrl = updated.CraftsmanshipImageUrl ?? "";
        settings.CraftsmanshipImagesJson = string.IsNullOrWhiteSpace(updated.CraftsmanshipImagesJson) ? "[]" : updated.CraftsmanshipImagesJson;
        settings.IsMaintenanceMode = updated.IsMaintenanceMode;
        settings.MaintenanceMessageAr = string.IsNullOrWhiteSpace(updated.MaintenanceMessageAr)
            ? "الموقع حالياً تحت التحديث والتطوير — سوف نعود بأقرب وقت ممكن"
            : updated.MaintenanceMessageAr;
        settings.MaintenanceMessageEn = string.IsNullOrWhiteSpace(updated.MaintenanceMessageEn)
            ? "Our website is currently under maintenance — we will be back shortly"
            : updated.MaintenanceMessageEn;
        settings.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(settings);
    }

    [Authorize]
    [HttpGet("backup")]
    public async Task<IActionResult> DownloadBackup()
    {
        var settings = await _db.StoreSettings.AsNoTracking().FirstOrDefaultAsync();
        var categories = await _db.Categories.AsNoTracking().OrderBy(c => c.DisplayOrder).ToListAsync();
        var jackets = await _db.Jackets.AsNoTracking().ToListAsync();
        var coupons = await _db.PromotionCoupons.AsNoTracking().ToListAsync();
        var orders = await _db.WholesaleOrders.Include(o => o.Items).AsNoTracking().ToListAsync();

        var backup = new FullBackupDto
        {
            ExportedAt = DateTime.UtcNow,
            Settings = settings,
            Categories = categories,
            Jackets = jackets,
            Coupons = coupons,
            Orders = orders
        };

        var json = JsonSerializer.Serialize(backup, new JsonSerializerOptions
        {
            WriteIndented = true,
            ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles
        });

        var bytes = Encoding.UTF8.GetBytes(json);
        return File(bytes, "application/json", $"barakat-backup-{DateTime.UtcNow:yyyy-MM-dd}.json");
    }

    [Authorize]
    [HttpPost("restore-backup")]
    public async Task<IActionResult> RestoreBackup([FromBody] FullBackupDto backup)
    {
        if (backup == null)
            return BadRequest(new { message = "ملف النسخة الاحتياطية غير صالح / Invalid backup file" });

        // 1. Restore Settings
        if (backup.Settings != null)
        {
            var s = await _db.StoreSettings.FirstOrDefaultAsync();
            if (s == null)
            {
                s = new StoreSettings { Id = 1 };
                _db.StoreSettings.Add(s);
            }
            s.BrandNameAr = backup.Settings.BrandNameAr;
            s.BrandNameEn = backup.Settings.BrandNameEn;
            s.LogoUrl = backup.Settings.LogoUrl ?? "";
            s.LogoDarkUrl = backup.Settings.LogoDarkUrl ?? "";
            s.TaglineAr = backup.Settings.TaglineAr;
            s.TaglineEn = backup.Settings.TaglineEn;
            s.WhatsAppNumber = backup.Settings.WhatsAppNumber;
            s.CurrencyCode = backup.Settings.CurrencyCode;
            s.CurrencySymbol = backup.Settings.CurrencySymbol;
            s.DefaultPiecesPerSeries = backup.Settings.DefaultPiecesPerSeries > 0 ? backup.Settings.DefaultPiecesPerSeries : 16;
            s.ShowPricesPublicly = backup.Settings.ShowPricesPublicly;
            s.ShowAnnouncement = backup.Settings.ShowAnnouncement;
            s.AnnouncementAr = backup.Settings.AnnouncementAr;
            s.AnnouncementEn = backup.Settings.AnnouncementEn;
            s.AddressAr = backup.Settings.AddressAr;
            s.AddressEn = backup.Settings.AddressEn;
            s.InstagramUrl = backup.Settings.InstagramUrl ?? "";
            s.FacebookUrl = backup.Settings.FacebookUrl ?? "";
            s.WhatsAppChannelUrl = backup.Settings.WhatsAppChannelUrl ?? "";
            s.CraftsmanshipImageUrl = backup.Settings.CraftsmanshipImageUrl ?? "";
            s.CraftsmanshipImagesJson = backup.Settings.CraftsmanshipImagesJson ?? "[]";
            s.IsMaintenanceMode = backup.Settings.IsMaintenanceMode;
            s.MaintenanceMessageAr = backup.Settings.MaintenanceMessageAr ?? "";
            s.MaintenanceMessageEn = backup.Settings.MaintenanceMessageEn ?? "";
            s.UpdatedAt = DateTime.UtcNow;
        }

        // 2. Clear existing catalog & restore Categories + Jackets cleanly
        var existingJackets = await _db.Jackets.ToListAsync();
        _db.Jackets.RemoveRange(existingJackets);
        await _db.SaveChangesAsync();

        var existingCats = await _db.Categories.ToListAsync();
        _db.Categories.RemoveRange(existingCats);
        await _db.SaveChangesAsync();

        var catIdMap = new Dictionary<int, int>();
        foreach (var c in backup.Categories)
        {
            var newCat = new Category
            {
                NameAr = c.NameAr,
                NameEn = c.NameEn,
                Slug = c.Slug,
                DefaultSizes = string.IsNullOrWhiteSpace(c.DefaultSizes) ? "7 - 8 - 9 - 10" : c.DefaultSizes,
                DisplayOrder = c.DisplayOrder
            };
            _db.Categories.Add(newCat);
            await _db.SaveChangesAsync();
            catIdMap[c.Id] = newCat.Id;
        }

        int fallbackCatId = catIdMap.Values.FirstOrDefault();
        foreach (var j in backup.Jackets)
        {
            var targetCatId = catIdMap.TryGetValue(j.CategoryId, out var mapped) ? mapped : fallbackCatId;
            _db.Jackets.Add(new Jacket
            {
                ModelCode = j.ModelCode,
                NameAr = j.NameAr,
                NameEn = j.NameEn,
                DescriptionAr = j.DescriptionAr ?? "",
                DescriptionEn = j.DescriptionEn ?? "",
                CategoryId = targetCatId,
                PiecesPerSeries = j.PiecesPerSeries > 0 ? j.PiecesPerSeries : 16,
                PricePerPiece = j.PricePerPiece,
                DiscountPercent = j.DiscountPercent,
                StockSeries = j.StockSeries,
                LowStockThreshold = j.LowStockThreshold,
                SizesRange = j.SizesRange ?? "",
                ColorsJson = j.ColorsJson ?? "[]",
                ImagesJson = j.ImagesJson ?? "[]",
                FabricAr = j.FabricAr ?? "",
                FabricEn = j.FabricEn ?? "",
                Season = j.Season ?? "Winter 2026",
                IsFeatured = j.IsFeatured,
                IsNewArrival = j.IsNewArrival,
                IsActive = j.IsActive,
                ShowPrice = j.ShowPrice,
                ViewsCount = j.ViewsCount,
                ClicksCount = j.ClicksCount,
                CartAddsCount = j.CartAddsCount,
                OrderedSeriesCount = j.OrderedSeriesCount,
                CreatedAt = j.CreatedAt,
                UpdatedAt = DateTime.UtcNow
            });
        }

        // 3. Restore Coupons
        var existingCoupons = await _db.PromotionCoupons.ToListAsync();
        _db.PromotionCoupons.RemoveRange(existingCoupons);
        foreach (var cp in backup.Coupons)
        {
            _db.PromotionCoupons.Add(new PromotionCoupon
            {
                Code = cp.Code,
                TitleAr = cp.TitleAr,
                TitleEn = cp.TitleEn,
                DiscountType = cp.DiscountType,
                DiscountValue = cp.DiscountValue,
                MinSeries = cp.MinSeries,
                IsActive = cp.IsActive,
                ExpiresAt = cp.ExpiresAt,
                UsageCount = cp.UsageCount,
                CreatedAt = cp.CreatedAt
            });
        }

        await _db.SaveChangesAsync();
        return Ok(new
        {
            restoredCategories = backup.Categories.Count,
            restoredJackets = backup.Jackets.Count,
            restoredCoupons = backup.Coupons.Count
        });
    }
}
