namespace CanvasStudio.Models;

public class NewsletterSubscriber
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public bool IsActive { get; set; } = true;
    public DateTime SubscribedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UnsubscribedAt { get; set; }
}
