namespace CanvasStudio.Models;

public enum GiftCardTransactionType { Issue, Redeem, Refund }

public class GiftCardTransaction
{
    public int Id { get; set; }
    public int GiftCardId { get; set; }
    public GiftCardTransactionType Type { get; set; }
    public decimal Amount { get; set; }
    public int? RelatedOrderId { get; set; }
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public GiftCard GiftCard { get; set; } = null!;
}
