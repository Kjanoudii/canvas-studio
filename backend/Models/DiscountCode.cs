namespace CanvasStudio.Models;

public enum DiscountType { Fixed, Percentage }

public class DiscountCode
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public DiscountType Type { get; set; }
    public decimal Value { get; set; }
    public decimal? MinOrderAmount { get; set; }
    public int? UsageLimit { get; set; }
    public int UsageCount { get; set; } = 0;
    public DateTime? ExpiresAt { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
