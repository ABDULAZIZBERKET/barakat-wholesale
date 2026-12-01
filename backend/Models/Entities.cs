using System.ComponentModel.DataAnnotations;

namespace Barakat.Api.Models;

public class AdminUser
{
    public int Id { get; set; }
    [Required, MaxLength(80)]
    public string Username { get; set; } = string.Empty;
    [Required]
    public string PasswordHash { get; set; } = string.Empty;
    [MaxLength(120)]
    public string FullName { get; set; } = string.Empty;
    [MaxLength(40)]
    public string Role { get; set; } = "Admin";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Category
{
    public int Id { get; set; }
    [Required, MaxLength(120)]
    public string NameAr { get; set; } = string.Empty;
    [Required, MaxLength(120)]
    public string NameEn { get; set; } = string.Empty;
    [Required, MaxLength(120)]
    public string Slug { get; set; } = string.Empty;
    [MaxLength(120)]
    public string DefaultSizes { get; set; } = "46 - 48 - 50 - 52 - 54";
    public int DisplayOrder { get; set; }
    public List<Jacket> Jackets { get; set; } = new();
}

public class Jacket
{
    public int Id { get; set; }

    [Required, MaxLength(50)]
    public string ModelCode { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string NameAr { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string NameEn { get; set; } = string.Empty;

    public string DescriptionAr { get; set; } = string.Empty;
    public string DescriptionEn { get; set; } = string.Empty;

    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    /// <summary>
    /// Number of pieces in one wholesale series (سارية). Default is 16.
    /// </summary>
    public int PiecesPerSeries { get; set; } = 16;

    /// <summary>
    /// Wholesale price per single piece in USD.
    /// </summary>
    public decimal PricePerPiece { get; set; }

    /// <summary>
    /// Optional direct discount percentage (0 - 90).
    /// </summary>
    public decimal DiscountPercent { get; set; } = 0;

    /// <summary>
    /// Available stock counted in series (ساريات).
    /// </summary>
    public int StockSeries { get; set; } = 0;

    /// <summary>
    /// Alert threshold in series for low-stock dashboard warnings.
    /// </summary>
    public int LowStockThreshold { get; set; } = 5;

    [MaxLength(120)]
    public string SizesRange { get; set; } = "46 - 48 - 50 - 52 - 54";

    /// <summary>
    /// JSON array of color objects: [{"nameAr":"أسود","nameEn":"Black","hex":"#111827"}]
    /// </summary>
    public string ColorsJson { get; set; } = "[]";

    /// <summary>
    /// JSON array of image URLs.
    /// </summary>
    public string ImagesJson { get; set; } = "[]";

    [MaxLength(150)]
    public string FabricAr { get; set; } = string.Empty;

    [MaxLength(150)]
    public string FabricEn { get; set; } = string.Empty;

    [MaxLength(60)]
    public string Season { get; set; } = "Winter 2026";

    public bool IsFeatured { get; set; } = false;
    public bool IsNewArrival { get; set; } = true;
    public bool IsActive { get; set; } = true;
    public bool ShowPrice { get; set; } = true;

    // Fast counters for dashboard sorting & quick insights
    public int ViewsCount { get; set; } = 0;
    public int ClicksCount { get; set; } = 0;
    public int CartAddsCount { get; set; } = 0;
    public int OrderedSeriesCount { get; set; } = 0;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class WholesaleOrder
{
    public int Id { get; set; }

    [Required, MaxLength(40)]
    public string OrderNumber { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string CustomerName { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string CustomerPhone { get; set; } = string.Empty;

    [MaxLength(120)]
    public string CustomerCity { get; set; } = string.Empty;

    [MaxLength(120)]
    public string CustomerCountry { get; set; } = string.Empty;

    [MaxLength(150)]
    public string CompanyName { get; set; } = string.Empty;

    public string Notes { get; set; } = string.Empty;

    /// <summary>
    /// New | Contacted | Preparing | Shipped | Completed | Cancelled
    /// </summary>
    [Required, MaxLength(30)]
    public string Status { get; set; } = "New";

    [MaxLength(40)]
    public string? CouponCode { get; set; }

    public decimal SubtotalAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TotalAmount { get; set; }

    public int TotalSeries { get; set; }
    public int TotalPieces { get; set; }

    [MaxLength(40)]
    public string Source { get; set; } = "CartWhatsApp";

    public string WhatsAppMessageText { get; set; } = string.Empty;
    public string AdminNotes { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<WholesaleOrderItem> Items { get; set; } = new();
}

public class WholesaleOrderItem
{
    public int Id { get; set; }
    public int WholesaleOrderId { get; set; }
    public WholesaleOrder? WholesaleOrder { get; set; }

    public int JacketId { get; set; }
    [MaxLength(50)]
    public string ModelCode { get; set; } = string.Empty;
    [MaxLength(200)]
    public string JacketNameAr { get; set; } = string.Empty;
    [MaxLength(200)]
    public string JacketNameEn { get; set; } = string.Empty;
    [MaxLength(80)]
    public string SelectedColor { get; set; } = string.Empty;

    public int SeriesCount { get; set; }
    public int PiecesPerSeries { get; set; } = 16;
    public int TotalPieces { get; set; }

    public decimal UnitPricePerPiece { get; set; }
    public decimal LineTotal { get; set; }
}

public class AnalyticsEvent
{
    public int Id { get; set; }
    /// <summary>
    /// PageView | JacketView | JacketClick | AddToCart | WhatsAppClick | OrderSubmitted
    /// </summary>
    [Required, MaxLength(40)]
    public string EventType { get; set; } = "PageView";

    public int? JacketId { get; set; }
    [MaxLength(80)]
    public string SessionId { get; set; } = string.Empty;
    [MaxLength(200)]
    public string Path { get; set; } = "/";
    [MaxLength(30)]
    public string DeviceType { get; set; } = "Desktop";
    [MaxLength(64)]
    public string IpAddress { get; set; } = "";
    [MaxLength(250)]
    public string Referrer { get; set; } = "";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class PromotionCoupon
{
    public int Id { get; set; }
    [Required, MaxLength(40)]
    public string Code { get; set; } = string.Empty;
    [MaxLength(150)]
    public string TitleAr { get; set; } = string.Empty;
    [MaxLength(150)]
    public string TitleEn { get; set; } = string.Empty;
    /// <summary>
    /// Percent | Fixed
    /// </summary>
    [MaxLength(20)]
    public string DiscountType { get; set; } = "Percent";
    public decimal DiscountValue { get; set; }
    public int MinSeries { get; set; } = 1;
    public bool IsActive { get; set; } = true;
    public DateTime? ExpiresAt { get; set; }
    public int UsageCount { get; set; } = 0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class StoreSettings
{
    public int Id { get; set; } = 1;
    [MaxLength(120)]
    public string BrandNameAr { get; set; } = "ملبوسات بركات";
    [MaxLength(120)]
    public string BrandNameEn { get; set; } = "Barakat";
    [MaxLength(500)]
    public string LogoUrl { get; set; } = "";
    [MaxLength(500)]
    public string LogoDarkUrl { get; set; } = "";
    [MaxLength(250)]
    public string TaglineAr { get; set; } = "تشكيلة الجاكيتات الشتوية الفاخرة للبيع بالجملة";
    [MaxLength(250)]
    public string TaglineEn { get; set; } = "Premium Wholesale Winter Jackets Collection";
    [MaxLength(40)]
    public string WhatsAppNumber { get; set; } = "+905368546310";
    [MaxLength(10)]
    public string CurrencyCode { get; set; } = "USD";
    [MaxLength(10)]
    public string CurrencySymbol { get; set; } = "$";
    public int DefaultPiecesPerSeries { get; set; } = 16;
    public bool ShowPricesPublicly { get; set; } = true;
    public bool ShowAnnouncement { get; set; } = true;
    [MaxLength(300)]
    public string AnnouncementAr { get; set; } = "تشكيلة شتاء 2026 وصلت الآن — البيع بالجملة بالسارية (16 قطعة) مع شحن سريع لجميع الدول";
    [MaxLength(300)]
    public string AnnouncementEn { get; set; } = "Winter 2026 Collection is Here — Wholesale by Series (16 pcs) with Fast International Shipping";
    [MaxLength(200)]
    public string AddressAr { get; set; } = "إسطنبول، تركيا — سوق الجملة للألبسة";
    [MaxLength(200)]
    public string AddressEn { get; set; } = "Istanbul, Turkey — Wholesale Fashion District";
    [MaxLength(200)]
    public string InstagramUrl { get; set; } = "";
    [MaxLength(200)]
    public string FacebookUrl { get; set; } = "";
    [MaxLength(300)]
    public string WhatsAppChannelUrl { get; set; } = "";
    [MaxLength(500)]
    public string CraftsmanshipImageUrl { get; set; } = "https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1400&q=85";
    public string CraftsmanshipImagesJson { get; set; } = "[]";
    public bool IsMaintenanceMode { get; set; } = false;
    [MaxLength(400)]
    public string MaintenanceMessageAr { get; set; } = "الموقع حالياً تحت التحديث والتطوير — سوف نعود بأقرب وقت ممكن";
    [MaxLength(400)]
    public string MaintenanceMessageEn { get; set; } = "Our website is currently under maintenance — we will be back shortly";
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
