namespace CanvasStudio.Models;

public class WorkshopSession
{
    public int Id { get; set; }
    public int WorkshopId { get; set; }
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public int Capacity { get; set; }
    public bool IsPublished { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Workshop Workshop { get; set; } = null!;
    public ICollection<Booking> Bookings { get; set; } = new List<Booking>();

    public int BookedCount => Bookings.Count(b => b.Status != BookingStatus.Cancelled);
    public bool IsFull => BookedCount >= Capacity;
}
