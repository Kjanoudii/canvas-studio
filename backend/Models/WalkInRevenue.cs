namespace CanvasStudio.Models;

public class WalkInRevenue
{
    public int Id { get; set; }
    public DateTime Date { get; set; }
    public decimal Amount { get; set; }
    public string? Description { get; set; }
    public int RecordedByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User RecordedBy { get; set; } = null!;
    public ICollection<WalkInActivity> Activities { get; set; } = new List<WalkInActivity>();
}
