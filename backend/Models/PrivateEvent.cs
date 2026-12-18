namespace CanvasStudio.Models;

public enum PrivateEventStatus { Pending, Approved, Rejected, Completed, Cancelled }

public class PrivateEvent
{
    public int Id { get; set; }
    public string ContactName { get; set; } = "";
    public string ContactEmail { get; set; } = "";
    public string ContactPhone { get; set; } = "";
    public string? OrganisationName { get; set; }
    public int PackageId { get; set; }
    public DateTime PreferredDate { get; set; }
    public DateTime? AlternateDate { get; set; }
    public int GuestCount { get; set; }
    public string? Message { get; set; }
    public PrivateEventStatus Status { get; set; } = PrivateEventStatus.Pending;
    public string? AdminNotes { get; set; }
    public decimal? QuotedPrice { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public PrivateEventPackage Package { get; set; } = null!;
}
