namespace CanvasStudio.Models;

public class NotificationSetting
{
    public int Id { get; set; }
    public string Key { get; set; } = "";
    public bool IsEnabled { get; set; } = true;
    public string? RecipientEmails { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
