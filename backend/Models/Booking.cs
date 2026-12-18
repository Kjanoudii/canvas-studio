namespace CanvasStudio.Models;

public enum BookingStatus { Pending, Confirmed, Cancelled, Attended }
public enum BookingPaymentStatus { Unpaid, Paid, Refunded }

public class Booking
{
    public int Id { get; set; }
    public int WorkshopSessionId { get; set; }
    public int? UserId { get; set; }
    public string GuestName { get; set; } = "";
    public string GuestEmail { get; set; } = "";
    public string? GuestPhone { get; set; }
    public int Quantity { get; set; } = 1;
    public decimal TotalAmount { get; set; }
    public BookingStatus Status { get; set; } = BookingStatus.Pending;
    public BookingPaymentStatus PaymentStatus { get; set; } = BookingPaymentStatus.Unpaid;
    public string? PaymentReference { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public WorkshopSession Session { get; set; } = null!;
    public User? User { get; set; }
}
