namespace CanvasStudio.Models;

public enum GiftCardStatus { Active, Redeemed, Expired, Cancelled }

public class GiftCard
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public decimal InitialBalance { get; set; }
    public decimal Balance { get; set; }
    public GiftCardStatus Status { get; set; } = GiftCardStatus.Active;
    public int? IssuedForOrderId { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<GiftCardTransaction> Transactions { get; set; } = new List<GiftCardTransaction>();
}
