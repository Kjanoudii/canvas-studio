namespace CanvasStudio.Models;

public class PrivateEventPackage
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public string? Includes { get; set; }
    public decimal StartingPrice { get; set; }
    public int MinGuests { get; set; } = 1;
    public int MaxGuests { get; set; } = 50;
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; } = 0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<PrivateEvent> Events { get; set; } = new List<PrivateEvent>();
}
