using System.ComponentModel.DataAnnotations;

namespace Barakat.Api.DTOs;

public record LoginRequest([Required] string Username, [Required] string Password);
public record ChangePasswordRequest([Required] string CurrentPassword, [Required, MinLength(6)] string NewPassword);

public record JacketColorDto(string NameAr, string NameEn, string Hex, string? ImageUrl = null);

public class JacketUpsertDto
{
    [Required] public string ModelCode { get; set; } = string.Empty;
    [Required] public string NameAr { get; set; } = string.Empty;
    [Required] public string NameEn { get; set; } = string.Empty;
    public string DescriptionAr { get; set; } = string.Empty;
    public string DescriptionEn { get; set; } = string.Empty;
    public int CategoryId { get; set; }
    public int PiecesPerSeries { get; set; } = 16;
    public decimal PricePerPiece { get; set; }
    public decimal DiscountPercent { get; set; } = 0;
    public int StockSeries { get; set; } = 0;
    public int LowStockThreshold { get; set; } = 5;
    public string SizesRange { get; set; } = "46 - 48 - 50 - 52 - 54";
    public List<JacketColorDto> Colors { get; set; } = new();
    public List<string> Images { get; set; } = new();
    public string FabricAr { get; set; } = string.Empty;
    public string FabricEn { get; set; } = string.Empty;
    public string Season { get; set; } = "Winter 2026";
    public bool IsFeatured { get; set; }
    public bool IsNewArrival { get; set; }
    public bool IsActive { get; set; } = true;
    public bool ShowPrice { get; set; } = true;
}

public record StockUpdateDto(int StockSeries, int? LowStockThreshold);

public class BulkUpdateJacketsDto
{
    public int? CategoryId { get; set; }
    /// <summary>
    /// SetDiscountPercent | AdjustPricePercent | AdjustPriceFixed | SetVisibility
    /// </summary>
    [Required] public string Action { get; set; } = "SetDiscountPercent";
    public decimal Value { get; set; }
    public bool? IsActive { get; set; }
}

public record CategoryCreateDto([Required] string NameAr, [Required] string NameEn, string? Slug, int DisplayOrder = 0, string? DefaultSizes = "46 - 48 - 50 - 52 - 54");

public class OrderItemInputDto
{
    public int JacketId { get; set; }
    public string SelectedColor { get; set; } = string.Empty;
    [Range(1, 10000)]
    public int SeriesCount { get; set; } = 1;
}

public class CreateOrderDto
{
    [Required] public string CustomerName { get; set; } = string.Empty;
    [Required] public string CustomerPhone { get; set; } = string.Empty;
    public string CustomerCity { get; set; } = string.Empty;
    public string CustomerCountry { get; set; } = string.Empty;
    public string CompanyName { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public string? CouponCode { get; set; }
    public string Source { get; set; } = "CartWhatsApp";
    public string Lang { get; set; } = "ar";
    [Required, MinLength(1)]
    public List<OrderItemInputDto> Items { get; set; } = new();
}

public record UpdateOrderStatusDto([Required] string Status, string? AdminNotes);

public class ConfirmSaleItemDto
{
    public int ItemId { get; set; }
    public int SeriesCount { get; set; }
}

public class ConfirmSaleDto
{
    public List<ConfirmSaleItemDto> Items { get; set; } = new();
    public decimal? AgreedTotalAmount { get; set; }
    public string? AdminNotes { get; set; }
}

public record TrackEventDto(
    [Required] string EventType,
    int? JacketId,
    string? SessionId,
    string? Path,
    string? DeviceType
);

public class CouponUpsertDto
{
    [Required] public string Code { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string TitleEn { get; set; } = string.Empty;
    public string DiscountType { get; set; } = "Percent";
    public decimal DiscountValue { get; set; }
    public int MinSeries { get; set; } = 1;
    public bool IsActive { get; set; } = true;
    public DateTime? ExpiresAt { get; set; }
}
