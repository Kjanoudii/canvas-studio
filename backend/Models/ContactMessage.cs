namespace CanvasStudio.Models;

public enum ContactMessageStatus { Unread, Read, Replied }

public class ContactMessage
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string? Phone { get; set; }
    public string Subject { get; set; } = "";
    public string Body { get; set; } = "";
    public ContactMessageStatus Status { get; set; } = ContactMessageStatus.Unread;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
