using Barakat.Api.Data;
using Barakat.Api.DTOs;
using Barakat.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AnalyticsController : ControllerBase
{
    private readonly AppDbContext _db;

    public AnalyticsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost("track")]
    public async Task<IActionResult> Track([FromBody] TrackEventDto dto)
    {
        var ip = Request.Headers["X-Forwarded-For"].FirstOrDefault()?.Split(',').FirstOrDefault()?.Trim()
                 ?? HttpContext.Connection.RemoteIpAddress?.ToString()
                 ?? "local";
        var referrer = Request.Headers.Referer.FirstOrDefault() ?? "";

        var evt = new AnalyticsEvent
        {
            EventType = dto.EventType,
            JacketId = dto.JacketId,
            SessionId = string.IsNullOrWhiteSpace(dto.SessionId) ? Guid.NewGuid().ToString("N")[..12] : dto.SessionId,
            Path = dto.Path ?? "/",
            DeviceType = dto.DeviceType ?? "Desktop",
            IpAddress = ip.Length > 60 ? ip[..60] : ip,
            Referrer = referrer.Length > 240 ? referrer[..240] : referrer,
            CreatedAt = DateTime.UtcNow
        };
        _db.AnalyticsEvents.Add(evt);

        if (dto.JacketId.HasValue)
        {
            var jacket = await _db.Jackets.FindAsync(dto.JacketId.Value);
            if (jacket != null)
            {
                switch (dto.EventType)
                {
                    case "JacketView":
                        jacket.ViewsCount++;
                        break;
                    case "JacketClick":
                        jacket.ClicksCount++;
                        break;
                    case "AddToCart":
                        jacket.CartAddsCount++;
                        break;
                }
            }
        }

        await _db.SaveChangesAsync();
        return Ok(new { tracked = true });
    }

    [Authorize]
    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard([FromQuery] int days = 14)
    {
        days = Math.Clamp(days, 7, 90);
        var since = DateTime.UtcNow.Date.AddDays(-(days - 1));

        var recentEvents = await _db.AnalyticsEvents
            .Where(e => e.CreatedAt >= since)
            .ToListAsync();

        var totalPageViews = recentEvents.Count(e => e.EventType == "PageView");
        var uniqueVisitors = recentEvents.Select(e => e.SessionId).Distinct().Count();
        var totalJacketClicks = recentEvents.Count(e => e.EventType is "JacketClick" or "JacketView");
        var totalCartAdds = recentEvents.Count(e => e.EventType == "AddToCart");
        var totalWhatsAppClicks = recentEvents.Count(e => e.EventType == "WhatsAppClick");

        var orders = await _db.WholesaleOrders.Include(o => o.Items).ToListAsync();
        var confirmedOrders = orders.Where(o => o.Status is "Preparing" or "Shipped" or "Completed").ToList();
        var totalOrders = confirmedOrders.Count;
        var newOrdersCount = orders.Count(o => o.Status is "New" or "Contacted");
        var totalSeriesOrdered = confirmedOrders.Sum(o => o.TotalSeries);
        var totalPiecesOrdered = confirmedOrders.Sum(o => o.TotalPieces);
        var totalRevenue = confirmedOrders.Sum(o => o.TotalAmount);

        var jackets = await _db.Jackets.Include(j => j.Category).ToListAsync();
        var lowStockJackets = jackets
            .Where(j => j.IsActive && j.StockSeries <= j.LowStockThreshold)
            .OrderBy(j => j.StockSeries)
            .Select(j => new
            {
                j.Id,
                j.ModelCode,
                j.NameAr,
                j.NameEn,
                j.StockSeries,
                j.LowStockThreshold
            })
            .ToList();

        var topRequestedJackets = jackets
            .OrderByDescending(j => j.OrderedSeriesCount)
            .ThenByDescending(j => j.ClicksCount)
            .Take(6)
            .Select(j => new
            {
                j.Id,
                j.ModelCode,
                j.NameAr,
                j.NameEn,
                j.ViewsCount,
                j.ClicksCount,
                j.CartAddsCount,
                j.OrderedSeriesCount,
                j.StockSeries,
                j.PricePerPiece
            })
            .ToList();

        var dailyStats = Enumerable.Range(0, days)
            .Select(offset => since.AddDays(offset))
            .Select(day =>
            {
                var dayEvents = recentEvents.Where(e => e.CreatedAt.Date == day).ToList();
                var dayOrders = orders.Where(o => o.CreatedAt.Date == day).ToList();
                return new
                {
                    date = day.ToString("MM-dd"),
                    fullDate = day.ToString("yyyy-MM-dd"),
                    visits = dayEvents.Count(e => e.EventType == "PageView"),
                    uniqueVisitors = dayEvents.Select(e => e.SessionId).Distinct().Count(),
                    clicks = dayEvents.Count(e => e.EventType is "JacketClick" or "JacketView"),
                    cartAdds = dayEvents.Count(e => e.EventType == "AddToCart"),
                    whatsAppClicks = dayEvents.Count(e => e.EventType == "WhatsAppClick"),
                    orders = dayOrders.Count,
                    revenue = dayOrders.Where(o => o.Status != "Cancelled").Sum(o => o.TotalAmount)
                };
            })
            .ToList();

        var ordersByStatus = orders
            .GroupBy(o => o.Status)
            .Select(g => new { status = g.Key, count = g.Count(), totalAmount = g.Sum(x => x.TotalAmount) })
            .ToList();

        var deviceBreakdown = recentEvents
            .Where(e => e.EventType == "PageView")
            .GroupBy(e => e.DeviceType)
            .Select(g => new { device = g.Key, count = g.Count() })
            .ToList();

        var recentVisitors = await _db.AnalyticsEvents
            .OrderByDescending(e => e.CreatedAt)
            .Take(15)
            .Select(e => new
            {
                e.Id,
                e.EventType,
                e.Path,
                e.DeviceType,
                e.IpAddress,
                e.SessionId,
                e.CreatedAt
            })
            .ToListAsync();

        return Ok(new
        {
            kpis = new
            {
                totalPageViews,
                uniqueVisitors,
                totalJacketClicks,
                totalCartAdds,
                totalWhatsAppClicks,
                totalOrders,
                newOrdersCount,
                totalSeriesOrdered,
                totalPiecesOrdered,
                totalRevenue,
                totalActiveModels = jackets.Count(j => j.IsActive),
                lowStockCount = lowStockJackets.Count
            },
            dailyStats,
            topRequestedJackets,
            lowStockJackets,
            ordersByStatus,
            deviceBreakdown,
            recentVisitors
        });
    }

    [Authorize]
    [HttpPost("reset-demo")]
    public async Task<IActionResult> ResetDemoAnalytics()
    {
        var allEvents = await _db.AnalyticsEvents.ToListAsync();
        _db.AnalyticsEvents.RemoveRange(allEvents);

        var allJackets = await _db.Jackets.ToListAsync();
        foreach (var j in allJackets)
        {
            j.ViewsCount = 0;
            j.ClicksCount = 0;
            j.CartAddsCount = 0;
        }

        await _db.SaveChangesAsync();
        return Ok(new { message = "تم تصفير عداد الزيارات والمشاهدات التجريبية بنجاح — من الآن فصاعداً كل رقم هو زائر حقيقي!" });
    }
}
