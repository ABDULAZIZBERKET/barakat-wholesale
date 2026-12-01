using Barakat.Api.Data;
using Barakat.Api.DTOs;
using Barakat.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CouponsController : ControllerBase
{
    private readonly AppDbContext _db;

    public CouponsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("validate")]
    public async Task<IActionResult> Validate([FromQuery] string code, [FromQuery] int totalSeries = 1, [FromQuery] decimal subtotal = 0)
    {
        if (string.IsNullOrWhiteSpace(code))
            return BadRequest(new { valid = false, message = "يرجى إدخال كود الخصم" });

        var normalized = code.Trim().ToUpperInvariant();
        var coupon = await _db.PromotionCoupons.FirstOrDefaultAsync(c => c.Code == normalized && c.IsActive);

        if (coupon == null)
            return NotFound(new { valid = false, message = "كود الخصم غير صالح / Invalid coupon code" });

        if (coupon.ExpiresAt.HasValue && coupon.ExpiresAt.Value < DateTime.UtcNow)
            return BadRequest(new { valid = false, message = "انتهت صلاحية كود الخصم / Coupon expired" });

        if (totalSeries < coupon.MinSeries)
            return BadRequest(new
            {
                valid = false,
                message = $"هذا الكود يتطلب {coupon.MinSeries} ساريات على الأقل / Requires at least {coupon.MinSeries} series"
            });

        var discountAmount = coupon.DiscountType == "Percent"
            ? Math.Round(subtotal * (coupon.DiscountValue / 100m), 2)
            : Math.Min(subtotal, coupon.DiscountValue);

        return Ok(new
        {
            valid = true,
            coupon.Code,
            coupon.TitleAr,
            coupon.TitleEn,
            coupon.DiscountType,
            coupon.DiscountValue,
            coupon.MinSeries,
            discountAmount
        });
    }

    [Authorize]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var coupons = await _db.PromotionCoupons.OrderByDescending(c => c.CreatedAt).ToListAsync();
        return Ok(coupons);
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CouponUpsertDto dto)
    {
        var code = dto.Code.Trim().ToUpperInvariant();
        if (await _db.PromotionCoupons.AnyAsync(c => c.Code == code))
            return BadRequest(new { message = "كود الخصم موجود مسبقاً / Coupon code already exists" });

        var coupon = new PromotionCoupon
        {
            Code = code,
            TitleAr = dto.TitleAr,
            TitleEn = dto.TitleEn,
            DiscountType = dto.DiscountType,
            DiscountValue = dto.DiscountValue,
            MinSeries = Math.Max(1, dto.MinSeries),
            IsActive = dto.IsActive,
            ExpiresAt = dto.ExpiresAt,
            CreatedAt = DateTime.UtcNow
        };
        _db.PromotionCoupons.Add(coupon);
        await _db.SaveChangesAsync();
        return Ok(coupon);
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] CouponUpsertDto dto)
    {
        var coupon = await _db.PromotionCoupons.FindAsync(id);
        if (coupon == null) return NotFound();

        coupon.Code = dto.Code.Trim().ToUpperInvariant();
        coupon.TitleAr = dto.TitleAr;
        coupon.TitleEn = dto.TitleEn;
        coupon.DiscountType = dto.DiscountType;
        coupon.DiscountValue = dto.DiscountValue;
        coupon.MinSeries = Math.Max(1, dto.MinSeries);
        coupon.IsActive = dto.IsActive;
        coupon.ExpiresAt = dto.ExpiresAt;

        await _db.SaveChangesAsync();
        return Ok(coupon);
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var coupon = await _db.PromotionCoupons.FindAsync(id);
        if (coupon == null) return NotFound();

        _db.PromotionCoupons.Remove(coupon);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
