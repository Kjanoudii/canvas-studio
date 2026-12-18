namespace CanvasStudio.Models;

public class Instructor
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string? Bio { get; set; }
    public string? ImageKey { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Workshop> Workshops { get; set; } = new List<Workshop>();
}
