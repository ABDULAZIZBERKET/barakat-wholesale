using Barakat.Api.Data;
using Barakat.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Controllers;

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
        settings.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(settings);
    }
}
