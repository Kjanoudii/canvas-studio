using CanvasStudio.Models;
using Microsoft.EntityFrameworkCore;

namespace CanvasStudio.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Instructor> Instructors => Set<Instructor>();
    public DbSet<Workshop> Workshops => Set<Workshop>();
    public DbSet<WorkshopSession> WorkshopSessions => Set<WorkshopSession>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<GiftCard> GiftCards => Set<GiftCard>();
    public DbSet<GiftCardTransaction> GiftCardTransactions => Set<GiftCardTransaction>();
    public DbSet<DiscountCode> DiscountCodes => Set<DiscountCode>();
    public DbSet<PrivateEventPackage> PrivateEventPackages => Set<PrivateEventPackage>();
    public DbSet<PrivateEvent> PrivateEvents => Set<PrivateEvent>();
    public DbSet<ContentBlock> ContentBlocks => Set<ContentBlock>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<NotificationSetting> NotificationSettings => Set<NotificationSetting>();
    public DbSet<NewsletterSubscriber> NewsletterSubscribers => Set<NewsletterSubscriber>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<WalkInRevenue> WalkInRevenues => Set<WalkInRevenue>();
    public DbSet<WalkInActivity> WalkInActivities => Set<WalkInActivity>();
    public DbSet<BlockedDate> BlockedDates => Set<BlockedDate>();
    public DbSet<CollaborateApplication> CollaborateApplications => Set<CollaborateApplication>();
    public DbSet<CorporateInquiry> CorporateInquiries => Set<CorporateInquiry>();
    public DbSet<ProductInquiry> ProductInquiries => Set<ProductInquiry>();
    public DbSet<WaitlistEntry> WaitlistEntries => Set<WaitlistEntry>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email).IsUnique();

        modelBuilder.Entity<Category>()
            .HasIndex(c => c.Slug).IsUnique();

        modelBuilder.Entity<Product>()
            .HasIndex(p => p.Slug).IsUnique();

        modelBuilder.Entity<GiftCard>()
            .HasIndex(g => g.Code).IsUnique();

        modelBuilder.Entity<DiscountCode>()
            .HasIndex(d => d.Code).IsUnique();

        modelBuilder.Entity<ContentBlock>()
            .HasIndex(cb => cb.Key).IsUnique();

        modelBuilder.Entity<NewsletterSubscriber>()
            .HasIndex(n => n.Email).IsUnique();

        modelBuilder.Entity<Order>()
            .HasIndex(o => o.OrderNumber).IsUnique();

        // Precision for decimals
        foreach (var prop in modelBuilder.Model.GetEntityTypes()
            .SelectMany(e => e.GetProperties())
            .Where(p => p.ClrType == typeof(decimal) || p.ClrType == typeof(decimal?)))
        {
            prop.SetPrecision(18);
            prop.SetScale(3);
        }
    }
}
