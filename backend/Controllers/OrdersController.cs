using System.Text;
using Barakat.Api.Data;
using Barakat.Api.DTOs;
using Barakat.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public OrdersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderDto dto)
    {
        if (dto.Items == null || dto.Items.Count == 0)
            return BadRequest(new { message = "السلة فارغة / Cart is empty" });

        var settings = await _db.StoreSettings.FirstOrDefaultAsync() ?? new StoreSettings();
        var jacketIds = dto.Items.Select(i => i.JacketId).Distinct().ToList();
        var jackets = await _db.Jackets.Where(j => jacketIds.Contains(j.Id)).ToDictionaryAsync(j => j.Id);

        var orderItems = new List<WholesaleOrderItem>();
        decimal subtotal = 0;
        int totalSeries = 0;
        int totalPieces = 0;

        foreach (var input in dto.Items)
        {
            if (!jackets.TryGetValue(input.JacketId, out var jacket))
                continue;

            var unitPrice = Math.Round(jacket.PricePerPiece * (1 - jacket.DiscountPercent / 100m), 2);
            var pieces = input.SeriesCount * jacket.PiecesPerSeries;
            var lineTotal = Math.Round(unitPrice * pieces, 2);

            orderItems.Add(new WholesaleOrderItem
            {
                JacketId = jacket.Id,
                ModelCode = jacket.ModelCode,
                JacketNameAr = jacket.NameAr,
                JacketNameEn = jacket.NameEn,
                SelectedColor = string.IsNullOrWhiteSpace(input.SelectedColor) ? "متنوع / Assorted" : input.SelectedColor,
                SeriesCount = input.SeriesCount,
                PiecesPerSeries = jacket.PiecesPerSeries,
                TotalPieces = pieces,
                UnitPricePerPiece = unitPrice,
                LineTotal = lineTotal
            });

            subtotal += lineTotal;
            totalSeries += input.SeriesCount;
            totalPieces += pieces;
        }

        if (orderItems.Count == 0)
            return BadRequest(new { message = "لم يتم العثور على الموديلات المطلوبة" });

        decimal discount = 0;
        string? appliedCoupon = null;

        if (!string.IsNullOrWhiteSpace(dto.CouponCode))
        {
            var code = dto.CouponCode.Trim().ToUpperInvariant();
            var coupon = await _db.PromotionCoupons.FirstOrDefaultAsync(c =>
                c.Code == code &&
                c.IsActive &&
                (!c.ExpiresAt.HasValue || c.ExpiresAt.Value >= DateTime.UtcNow));

            if (coupon != null && totalSeries >= coupon.MinSeries)
            {
                discount = coupon.DiscountType == "Percent"
                    ? Math.Round(subtotal * (coupon.DiscountValue / 100m), 2)
                    : Math.Min(subtotal, coupon.DiscountValue);
                appliedCoupon = coupon.Code;
                coupon.UsageCount += 1;
            }
        }

        var totalAmount = Math.Max(0, subtotal - discount);
        var count = await _db.WholesaleOrders.CountAsync();
        var orderNumber = $"BRK-{DateTime.UtcNow.Year}-{1001 + count}";

        var waMessage = BuildWhatsAppMessage(orderNumber, dto, orderItems, totalSeries, totalPieces, subtotal, discount, totalAmount, settings, appliedCoupon);

        var order = new WholesaleOrder
        {
            OrderNumber = orderNumber,
            CustomerName = dto.CustomerName.Trim(),
            CustomerPhone = dto.CustomerPhone.Trim(),
            CustomerCity = dto.CustomerCity.Trim(),
            CustomerCountry = dto.CustomerCountry.Trim(),
            CompanyName = dto.CompanyName.Trim(),
            Notes = dto.Notes.Trim(),
            Status = "New",
            CouponCode = appliedCoupon,
            SubtotalAmount = subtotal,
            DiscountAmount = discount,
            TotalAmount = totalAmount,
            TotalSeries = totalSeries,
            TotalPieces = totalPieces,
            Source = dto.Source,
            WhatsAppMessageText = waMessage,
            Items = orderItems,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.WholesaleOrders.Add(order);
        _db.AnalyticsEvents.Add(new AnalyticsEvent
        {
            EventType = "OrderSubmitted",
            SessionId = dto.CustomerPhone,
            Path = "/cart",
            DeviceType = "Web",
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync();

        var cleanPhone = new string(settings.WhatsAppNumber.Where(char.IsDigit).ToArray());
        var whatsAppUrl = $"https://wa.me/{cleanPhone}?text={Uri.EscapeDataString(waMessage)}";

        return Ok(new
        {
            order.Id,
            order.OrderNumber,
            order.TotalSeries,
            order.TotalPieces,
            order.SubtotalAmount,
            order.DiscountAmount,
            order.TotalAmount,
            order.Status,
            whatsAppMessageText = waMessage,
            whatsAppUrl
        });
    }

    private static string BuildWhatsAppMessage(
        string orderNumber,
        CreateOrderDto dto,
        List<WholesaleOrderItem> items,
        int totalSeries,
        int totalPieces,
        decimal subtotal,
        decimal discount,
        decimal total,
        StoreSettings settings,
        string? couponCode)
    {
        var sb = new StringBuilder();
        bool isEn = string.Equals(dto.Lang, "en", StringComparison.OrdinalIgnoreCase);

        if (isEn)
        {
            sb.AppendLine($"🧥 *New Wholesale Order — {settings.BrandNameEn}*");
            sb.AppendLine($"📋 Order No: *{orderNumber}*");
            sb.AppendLine("━━━━━━━━━━━━━━━━━━━━");
            sb.AppendLine($"👤 Name: {dto.CustomerName}");
            if (!string.IsNullOrWhiteSpace(dto.CompanyName)) sb.AppendLine($"🏢 Company: {dto.CompanyName}");
            sb.AppendLine($"📞 Phone: {dto.CustomerPhone}");
            if (!string.IsNullOrWhiteSpace(dto.CustomerCity) || !string.IsNullOrWhiteSpace(dto.CustomerCountry))
                sb.AppendLine($"📍 Location: {dto.CustomerCity} {dto.CustomerCountry}".Trim());
            sb.AppendLine("━━━━━━━━━━━━━━━━━━━━");
            sb.AppendLine("📦 *Selected Models:*");
            int idx = 1;
            foreach (var item in items)
            {
                sb.AppendLine($"{idx}. Model *[{item.ModelCode}]* — {item.JacketNameEn}");
                sb.AppendLine($"   • Quantity: *{item.SeriesCount} Series* ({item.TotalPieces} pcs — full color assortment)");
                idx++;
            }
            sb.AppendLine("━━━━━━━━━━━━━━━━━━━━");
            sb.AppendLine($"📊 *Total Series:* {totalSeries} Series ({totalPieces} pieces)");
            if (!string.IsNullOrWhiteSpace(couponCode))
                sb.AppendLine($"🏷️ Promo Code: {couponCode}");
            if (!string.IsNullOrWhiteSpace(dto.Notes))
                sb.AppendLine($"📝 Notes: {dto.Notes}");
        }
        else
        {
            sb.AppendLine($"🧥 *طلب جملة جديد — {settings.BrandNameAr}*");
            sb.AppendLine($"📋 رقم الطلب: *{orderNumber}*");
            sb.AppendLine("━━━━━━━━━━━━━━━━━━━━");
            sb.AppendLine($"👤 الاسم: {dto.CustomerName}");
            if (!string.IsNullOrWhiteSpace(dto.CompanyName)) sb.AppendLine($"🏢 المحل/الشركة: {dto.CompanyName}");
            sb.AppendLine($"📞 الهاتف: {dto.CustomerPhone}");
            if (!string.IsNullOrWhiteSpace(dto.CustomerCity) || !string.IsNullOrWhiteSpace(dto.CustomerCountry))
                sb.AppendLine($"📍 المدينة/الدولة: {dto.CustomerCity} {dto.CustomerCountry}".Trim());
            sb.AppendLine("━━━━━━━━━━━━━━━━━━━━");
            sb.AppendLine("📦 *الموديلات المختارة:*");
            int idx = 1;
            foreach (var item in items)
            {
                sb.AppendLine($"{idx}) رقم الموديل: *[{item.ModelCode}]* — {item.JacketNameAr}");
                sb.AppendLine($"   • الكمية: *{item.SeriesCount} سارية* ({item.TotalPieces} قطعة — السارية تشمل جميع الألوان)");
                idx++;
            }
            sb.AppendLine("━━━━━━━━━━━━━━━━━━━━");
            sb.AppendLine($"📊 *إجمالي الساريات:* {totalSeries} سارية ({totalPieces} قطعة)");
            if (!string.IsNullOrWhiteSpace(couponCode))
                sb.AppendLine($"🏷️ كود الخصم: {couponCode}");
            if (!string.IsNullOrWhiteSpace(dto.Notes))
                sb.AppendLine($"📝 ملاحظات: {dto.Notes}");
        }

        return sb.ToString();
    }

    [Authorize]
    [HttpGet]
    public async Task<IActionResult> GetOrders([FromQuery] string? status, [FromQuery] string? search)
    {
        var query = _db.WholesaleOrders.Include(o => o.Items).AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && status != "All")
            query = query.Where(o => o.Status == status);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(o =>
                o.OrderNumber.ToLower().Contains(s) ||
                o.CustomerName.ToLower().Contains(s) ||
                o.CustomerPhone.Contains(s) ||
                o.CompanyName.ToLower().Contains(s));
        }

        var orders = await query.OrderByDescending(o => o.CreatedAt).ToListAsync();
        return Ok(orders);
    }

    [Authorize]
    [HttpGet("customers")]
    public async Task<IActionResult> GetCustomers()
    {
        var orders = await _db.WholesaleOrders
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        var customers = orders
            .GroupBy(o => new string(o.CustomerPhone.Where(char.IsDigit).ToArray()))
            .Select(g =>
            {
                var latest = g.First();
                var confirmed = g.Where(o => o.Status is "Preparing" or "Shipped" or "Completed").ToList();
                var totalSeriesBought = confirmed.Sum(o => o.TotalSeries);
                var totalPiecesBought = confirmed.Sum(o => o.TotalPieces);
                var totalSpent = confirmed.Sum(o => o.TotalAmount);

                return new
                {
                    phoneKey = g.Key,
                    customerName = latest.CustomerName,
                    customerPhone = latest.CustomerPhone,
                    companyName = g.Select(x => x.CompanyName).FirstOrDefault(x => !string.IsNullOrWhiteSpace(x)) ?? "",
                    customerCity = g.Select(x => x.CustomerCity).FirstOrDefault(x => !string.IsNullOrWhiteSpace(x)) ?? "",
                    customerCountry = g.Select(x => x.CustomerCountry).FirstOrDefault(x => !string.IsNullOrWhiteSpace(x)) ?? "",
                    totalInquiries = g.Count(),
                    confirmedOrdersCount = confirmed.Count,
                    totalSeriesBought,
                    totalPiecesBought,
                    totalSpent,
                    isVip = totalSeriesBought >= 10 || confirmed.Count >= 2,
                    lastOrderDate = latest.CreatedAt
                };
            })
            .OrderByDescending(c => c.totalSpent)
            .ThenByDescending(c => c.lastOrderDate)
            .ToList();

        return Ok(customers);
    }

    [Authorize]
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateOrderStatusDto dto)
    {
        var order = await _db.WholesaleOrders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id);
        if (order == null) return NotFound();

        var previousStatus = order.Status;
        order.Status = dto.Status;
        if (dto.AdminNotes != null) order.AdminNotes = dto.AdminNotes;
        order.UpdatedAt = DateTime.UtcNow;

        // Auto-deduct stock when moving into Preparing/Shipped/Completed for the first time
        bool wasCommitted = previousStatus is "Preparing" or "Shipped" or "Completed";
        bool isNowCommitted = dto.Status is "Preparing" or "Shipped" or "Completed";

        if (!wasCommitted && isNowCommitted)
        {
            foreach (var item in order.Items)
            {
                var jacket = await _db.Jackets.FindAsync(item.JacketId);
                if (jacket != null)
                    jacket.StockSeries = Math.Max(0, jacket.StockSeries - item.SeriesCount);
            }
        }
        else if (wasCommitted && dto.Status == "Cancelled")
        {
            foreach (var item in order.Items)
            {
                var jacket = await _db.Jackets.FindAsync(item.JacketId);
                if (jacket != null)
                    jacket.StockSeries += item.SeriesCount;
            }
        }

        await _db.SaveChangesAsync();
        return Ok(order);
    }

    [Authorize]
    [HttpPut("{id:int}/confirm-sale")]
    public async Task<IActionResult> ConfirmSale(int id, [FromBody] ConfirmSaleDto dto)
    {
        var order = await _db.WholesaleOrders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id);
        if (order == null) return NotFound();

        bool wasAlreadySold = order.Status is "Preparing" or "Shipped" or "Completed";

        // Restore previous stock/counters if already sold and being re-edited
        if (wasAlreadySold)
        {
            foreach (var oldItem in order.Items)
            {
                var j = await _db.Jackets.FindAsync(oldItem.JacketId);
                if (j != null)
                {
                    j.StockSeries += oldItem.SeriesCount;
                    j.OrderedSeriesCount = Math.Max(0, j.OrderedSeriesCount - oldItem.SeriesCount);
                }
            }
        }

        // Update item series counts (remove any set to 0)
        var updatesById = dto.Items.ToDictionary(x => x.ItemId, x => Math.Max(0, x.SeriesCount));
        var toRemove = new List<WholesaleOrderItem>();

        foreach (var item in order.Items)
        {
            if (updatesById.TryGetValue(item.Id, out var newSeries))
            {
                if (newSeries <= 0)
                {
                    toRemove.Add(item);
                }
                else
                {
                    item.SeriesCount = newSeries;
                    item.TotalPieces = newSeries * item.PiecesPerSeries;
                    item.LineTotal = Math.Round(item.TotalPieces * item.UnitPricePerPiece, 2);
                }
            }
        }

        foreach (var rem in toRemove)
        {
            order.Items.Remove(rem);
            _db.WholesaleOrderItems.Remove(rem);
        }

        if (order.Items.Count == 0)
            return BadRequest(new { message = "يجب إبقاء موديل واحد على الأقل لتأكيد البيع / Keep at least one model to confirm sale" });

        order.TotalSeries = order.Items.Sum(i => i.SeriesCount);
        order.TotalPieces = order.Items.Sum(i => i.TotalPieces);
        order.SubtotalAmount = order.Items.Sum(i => i.LineTotal);
        order.TotalAmount = dto.AgreedTotalAmount.HasValue && dto.AgreedTotalAmount.Value >= 0
            ? dto.AgreedTotalAmount.Value
            : Math.Max(0, order.SubtotalAmount - order.DiscountAmount);
        order.Status = "Completed";
        if (dto.AdminNotes != null) order.AdminNotes = dto.AdminNotes;
        order.UpdatedAt = DateTime.UtcNow;

        // Deduct stock and count confirmed ordered series
        foreach (var item in order.Items)
        {
            var j = await _db.Jackets.FindAsync(item.JacketId);
            if (j != null)
            {
                j.StockSeries = Math.Max(0, j.StockSeries - item.SeriesCount);
                j.OrderedSeriesCount += item.SeriesCount;
            }
        }

        await _db.SaveChangesAsync();
        return Ok(order);
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteOrder(int id)
    {
        var order = await _db.WholesaleOrders.FindAsync(id);
        if (order == null) return NotFound();

        _db.WholesaleOrders.Remove(order);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpGet("export-csv")]
    public async Task<IActionResult> ExportCsv()
    {
        var orders = await _db.WholesaleOrders
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        var sb = new StringBuilder();
        sb.AppendLine("OrderNumber,Date,CustomerName,Company,Phone,City,Country,Status,TotalSeries,TotalPieces,TotalAmountUSD,Models");

        foreach (var o in orders)
        {
            var models = string.Join(" | ", o.Items.Select(i => $"{i.ModelCode} x{i.SeriesCount}s"));
            sb.AppendLine($"\"{o.OrderNumber}\",\"{o.CreatedAt:yyyy-MM-dd HH:mm}\",\"{o.CustomerName}\",\"{o.CompanyName}\",\"{o.CustomerPhone}\",\"{o.CustomerCity}\",\"{o.CustomerCountry}\",\"{o.Status}\",{o.TotalSeries},{o.TotalPieces},{o.TotalAmount:F2},\"{models}\"");
        }

        // UTF-8 with BOM so Excel displays Arabic cleanly!
        var bytes = Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(sb.ToString())).ToArray();
        return File(bytes, "text/csv; charset=utf-8", $"barakat-orders-{DateTime.UtcNow:yyyyMMdd}.csv");
    }
}
