using System.Text.Json;
using Barakat.Api.Data;
using Barakat.Api.DTOs;
using Barakat.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class JacketsController : ControllerBase
{
    private readonly AppDbContext _db;
    private static readonly JsonSerializerOptions JsonOpts = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

    public JacketsController(AppDbContext db)
    {
        _db = db;
    }

    private static object MapJacket(Jacket j)
    {
        var colors = SafeDeserialize<List<JacketColorDto>>(j.ColorsJson) ?? new();
        var images = SafeDeserialize<List<string>>(j.ImagesJson) ?? new();
        var finalPricePerPiece = Math.Round(j.PricePerPiece * (1 - j.DiscountPercent / 100m), 2);
        var pricePerSeries = Math.Round(finalPricePerPiece * j.PiecesPerSeries, 2);

        return new
        {
            j.Id,
            j.ModelCode,
            j.NameAr,
            j.NameEn,
            j.DescriptionAr,
            j.DescriptionEn,
            j.CategoryId,
            categoryNameAr = j.Category?.NameAr ?? "",
            categoryNameEn = j.Category?.NameEn ?? "",
            categorySlug = j.Category?.Slug ?? "",
            j.PiecesPerSeries,
            j.PricePerPiece,
            j.DiscountPercent,
            finalPricePerPiece,
            pricePerSeries,
            j.StockSeries,
            j.LowStockThreshold,
            isLowStock = j.StockSeries <= j.LowStockThreshold,
            sizesRange = string.IsNullOrWhiteSpace(j.SizesRange) ? (j.Category?.DefaultSizes ?? "") : j.SizesRange,
            colors,
            images,
            j.FabricAr,
            j.FabricEn,
            j.Season,
            j.IsFeatured,
            j.IsNewArrival,
            j.IsActive,
            j.ShowPrice,
            j.ViewsCount,
            j.ClicksCount,
            j.CartAddsCount,
            j.OrderedSeriesCount,
            j.CreatedAt,
            j.UpdatedAt
        };
    }

    private static T? SafeDeserialize<T>(string json)
    {
        try { return JsonSerializer.Deserialize<T>(json, JsonOpts); }
        catch { return default; }
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var cats = await _db.Categories
            .OrderBy(c => c.DisplayOrder)
            .Select(c => new
            {
                c.Id,
                c.NameAr,
                c.NameEn,
                c.Slug,
                c.DefaultSizes,
                c.DisplayOrder,
                jacketsCount = c.Jackets.Count(j => j.IsActive)
            })
            .ToListAsync();
        return Ok(cats);
    }

    [Authorize]
    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory([FromBody] CategoryCreateDto dto)
    {
        var slug = string.IsNullOrWhiteSpace(dto.Slug)
            ? dto.NameEn.ToLowerInvariant().Replace(" ", "-")
            : dto.Slug.Trim().ToLowerInvariant();

        if (await _db.Categories.AnyAsync(c => c.Slug == slug))
            return BadRequest(new { message = "Category slug already exists" });

        var cat = new Category
        {
            NameAr = dto.NameAr.Trim(),
            NameEn = dto.NameEn.Trim(),
            Slug = slug,
            DefaultSizes = string.IsNullOrWhiteSpace(dto.DefaultSizes) ? "46 - 48 - 50 - 52 - 54" : dto.DefaultSizes.Trim(),
            DisplayOrder = dto.DisplayOrder
        };
        _db.Categories.Add(cat);
        await _db.SaveChangesAsync();
        return Ok(cat);
    }

    [Authorize]
    [HttpPut("categories/{id:int}")]
    public async Task<IActionResult> UpdateCategory(int id, [FromBody] CategoryCreateDto dto)
    {
        var cat = await _db.Categories.FindAsync(id);
        if (cat == null) return NotFound();

        var slug = string.IsNullOrWhiteSpace(dto.Slug)
            ? dto.NameEn.ToLowerInvariant().Replace(" ", "-")
            : dto.Slug.Trim().ToLowerInvariant();

        if (await _db.Categories.AnyAsync(c => c.Slug == slug && c.Id != id))
            return BadRequest(new { message = "الرابط المختصر للقسم مستخدم مسبقاً / Category slug already exists" });

        cat.NameAr = dto.NameAr.Trim();
        cat.NameEn = dto.NameEn.Trim();
        cat.Slug = slug;
        if (!string.IsNullOrWhiteSpace(dto.DefaultSizes))
        {
            var newSizes = dto.DefaultSizes.Trim();
            cat.DefaultSizes = newSizes;
            // Automatically sync sizes of all existing jackets in this category!
            var catJackets = await _db.Jackets.Where(j => j.CategoryId == id).ToListAsync();
            foreach (var j in catJackets)
            {
                j.SizesRange = newSizes;
                j.UpdatedAt = DateTime.UtcNow;
            }
        }
        cat.DisplayOrder = dto.DisplayOrder;

        await _db.SaveChangesAsync();
        return Ok(cat);
    }

    [Authorize]
    [HttpDelete("categories/{id:int}")]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        var cat = await _db.Categories.Include(c => c.Jackets).FirstOrDefaultAsync(c => c.Id == id);
        if (cat == null) return NotFound();

        if (cat.Jackets.Count > 0)
            return BadRequest(new { message = $"لا يمكن حذف هذا القسم لأنه يحتوي على {cat.Jackets.Count} موديلات — انقل الموديلات لقسم آخر أولاً / Cannot delete category with {cat.Jackets.Count} jackets" });

        _db.Categories.Remove(cat);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] int? categoryId,
        [FromQuery] string? categorySlug,
        [FromQuery] bool? featured,
        [FromQuery] bool? newArrival,
        [FromQuery] bool includeInactive = false,
        [FromQuery] string? sort = "newest")
    {
        var query = _db.Jackets.Include(j => j.Category).AsQueryable();

        if (!includeInactive)
            query = query.Where(j => j.IsActive);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(j =>
                j.ModelCode.ToLower().Contains(s) ||
                j.NameAr.ToLower().Contains(s) ||
                j.NameEn.ToLower().Contains(s) ||
                j.FabricAr.ToLower().Contains(s));
        }

        if (categoryId.HasValue)
            query = query.Where(j => j.CategoryId == categoryId.Value);

        if (!string.IsNullOrWhiteSpace(categorySlug))
            query = query.Where(j => j.Category != null && j.Category.Slug == categorySlug);

        if (featured == true)
            query = query.Where(j => j.IsFeatured);

        if (newArrival == true)
            query = query.Where(j => j.IsNewArrival);

        query = sort switch
        {
            "most_requested" => query.OrderByDescending(j => j.OrderedSeriesCount).ThenByDescending(j => j.ClicksCount),
            "most_viewed" => query.OrderByDescending(j => j.ViewsCount),
            "price_asc" => query.OrderBy(j => j.PricePerPiece),
            "price_desc" => query.OrderByDescending(j => j.PricePerPiece),
            "low_stock" => query.OrderBy(j => j.StockSeries),
            _ => query.OrderByDescending(j => j.CreatedAt)
        };

        var items = await query.ToListAsync();
        return Ok(items.Select(MapJacket));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var jacket = await _db.Jackets.Include(j => j.Category).FirstOrDefaultAsync(j => j.Id == id);
        if (jacket == null) return NotFound();
        return Ok(MapJacket(jacket));
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] JacketUpsertDto dto)
    {
        var code = dto.ModelCode.Trim().ToUpperInvariant();
        if (await _db.Jackets.AnyAsync(j => j.ModelCode == code))
            return BadRequest(new { message = $"رقم الموديل {code} مستخدم مسبقاً / Model code already exists" });

        var cat = await _db.Categories.FindAsync(dto.CategoryId);
        var resolvedSizes = string.IsNullOrWhiteSpace(dto.SizesRange)
            ? (cat?.DefaultSizes ?? "7 - 8 - 9 - 10")
            : dto.SizesRange.Trim();

        var jacket = new Jacket
        {
            ModelCode = code,
            NameAr = dto.NameAr.Trim(),
            NameEn = dto.NameEn.Trim(),
            DescriptionAr = dto.DescriptionAr,
            DescriptionEn = dto.DescriptionEn,
            CategoryId = dto.CategoryId,
            PiecesPerSeries = dto.PiecesPerSeries > 0 ? dto.PiecesPerSeries : 16,
            PricePerPiece = dto.PricePerPiece,
            DiscountPercent = Math.Clamp(dto.DiscountPercent, 0, 90),
            StockSeries = Math.Max(0, dto.StockSeries),
            LowStockThreshold = Math.Max(0, dto.LowStockThreshold),
            SizesRange = resolvedSizes,
            ColorsJson = JsonSerializer.Serialize(dto.Colors, JsonOpts),
            ImagesJson = JsonSerializer.Serialize(dto.Images, JsonOpts),
            FabricAr = dto.FabricAr,
            FabricEn = dto.FabricEn,
            Season = dto.Season,
            IsFeatured = dto.IsFeatured,
            IsNewArrival = dto.IsNewArrival,
            IsActive = dto.IsActive,
            ShowPrice = dto.ShowPrice,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Jackets.Add(jacket);
        await _db.SaveChangesAsync();
        await _db.Entry(jacket).Reference(j => j.Category).LoadAsync();

        return CreatedAtAction(nameof(GetById), new { id = jacket.Id }, MapJacket(jacket));
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] JacketUpsertDto dto)
    {
        var jacket = await _db.Jackets.FindAsync(id);
        if (jacket == null) return NotFound();

        var code = dto.ModelCode.Trim().ToUpperInvariant();
        if (await _db.Jackets.AnyAsync(j => j.ModelCode == code && j.Id != id))
            return BadRequest(new { message = $"رقم الموديل {code} مستخدم لموديل آخر" });

        jacket.ModelCode = code;
        jacket.NameAr = dto.NameAr.Trim();
        jacket.NameEn = dto.NameEn.Trim();
        jacket.DescriptionAr = dto.DescriptionAr;
        jacket.DescriptionEn = dto.DescriptionEn;
        jacket.CategoryId = dto.CategoryId;
        jacket.PiecesPerSeries = dto.PiecesPerSeries > 0 ? dto.PiecesPerSeries : 16;
        jacket.PricePerPiece = dto.PricePerPiece;
        jacket.DiscountPercent = Math.Clamp(dto.DiscountPercent, 0, 90);
        jacket.StockSeries = Math.Max(0, dto.StockSeries);
        jacket.LowStockThreshold = Math.Max(0, dto.LowStockThreshold);
        jacket.SizesRange = dto.SizesRange;
        jacket.ColorsJson = JsonSerializer.Serialize(dto.Colors, JsonOpts);
        jacket.ImagesJson = JsonSerializer.Serialize(dto.Images, JsonOpts);
        jacket.FabricAr = dto.FabricAr;
        jacket.FabricEn = dto.FabricEn;
        jacket.Season = dto.Season;
        jacket.IsFeatured = dto.IsFeatured;
        jacket.IsNewArrival = dto.IsNewArrival;
        jacket.IsActive = dto.IsActive;
        jacket.ShowPrice = dto.ShowPrice;
        jacket.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        await _db.Entry(jacket).Reference(j => j.Category).LoadAsync();

        return Ok(MapJacket(jacket));
    }

    [Authorize]
    [HttpPatch("{id:int}/stock")]
    public async Task<IActionResult> UpdateStock(int id, [FromBody] StockUpdateDto dto)
    {
        var jacket = await _db.Jackets.Include(j => j.Category).FirstOrDefaultAsync(j => j.Id == id);
        if (jacket == null) return NotFound();

        jacket.StockSeries = Math.Max(0, dto.StockSeries);
        if (dto.LowStockThreshold.HasValue)
            jacket.LowStockThreshold = Math.Max(0, dto.LowStockThreshold.Value);
        jacket.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(MapJacket(jacket));
    }

    [Authorize]
    [HttpPost("bulk-update")]
    public async Task<IActionResult> BulkUpdate([FromBody] BulkUpdateJacketsDto dto)
    {
        var query = _db.Jackets.AsQueryable();
        if (dto.CategoryId.HasValue && dto.CategoryId.Value > 0)
            query = query.Where(j => j.CategoryId == dto.CategoryId.Value);

        var items = await query.ToListAsync();
        if (items.Count == 0)
            return BadRequest(new { message = "لا توجد موديلات مطابقة للتعديل الجماعي / No matching jackets" });

        foreach (var j in items)
        {
            switch (dto.Action)
            {
                case "SetDiscountPercent":
                    j.DiscountPercent = Math.Clamp(dto.Value, 0, 90);
                    break;
                case "AdjustPricePercent":
                    var nextPctPrice = Math.Round(j.PricePerPiece * (1 + dto.Value / 100m), 2);
                    j.PricePerPiece = Math.Max(0.5m, nextPctPrice);
                    break;
                case "AdjustPriceFixed":
                    j.PricePerPiece = Math.Max(0.5m, Math.Round(j.PricePerPiece + dto.Value, 2));
                    break;
                case "SetVisibility":
                    if (dto.IsActive.HasValue) j.IsActive = dto.IsActive.Value;
                    break;
            }
            j.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        return Ok(new { updatedCount = items.Count });
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var jacket = await _db.Jackets.FindAsync(id);
        if (jacket == null) return NotFound();

        _db.Jackets.Remove(jacket);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
