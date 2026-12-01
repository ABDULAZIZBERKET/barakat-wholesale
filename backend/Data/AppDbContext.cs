using Barakat.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Jacket> Jackets => Set<Jacket>();
    public DbSet<WholesaleOrder> WholesaleOrders => Set<WholesaleOrder>();
    public DbSet<WholesaleOrderItem> WholesaleOrderItems => Set<WholesaleOrderItem>();
    public DbSet<AnalyticsEvent> AnalyticsEvents => Set<AnalyticsEvent>();
    public DbSet<PromotionCoupon> PromotionCoupons => Set<PromotionCoupon>();
    public DbSet<StoreSettings> StoreSettings => Set<StoreSettings>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<AdminUser>()
            .HasIndex(u => u.Username)
            .IsUnique();

        modelBuilder.Entity<Category>()
            .HasIndex(c => c.Slug)
            .IsUnique();

        modelBuilder.Entity<Jacket>()
            .HasIndex(j => j.ModelCode)
            .IsUnique();

        modelBuilder.Entity<WholesaleOrder>()
            .HasIndex(o => o.OrderNumber)
            .IsUnique();

        modelBuilder.Entity<PromotionCoupon>()
            .HasIndex(c => c.Code)
            .IsUnique();

        modelBuilder.Entity<WholesaleOrderItem>()
            .HasOne(i => i.WholesaleOrder)
            .WithMany(o => o.Items)
            .HasForeignKey(i => i.WholesaleOrderId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
