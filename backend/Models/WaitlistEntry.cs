namespace CanvasStudio.Models;

public class WaitlistEntry
{
    public int Id { get; set; }
    public int WorkshopSessionId { get; set; }
    public string Email { get; set; } = "";
    public string Name { get; set; } = "";
    public bool Notified { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public WorkshopSession Session { get; set; } = null!;
}
