namespace CanvasStudio.Models;

public class Workshop
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string? ImageKey { get; set; }
    public decimal Price { get; set; }
    public int DurationMinutes { get; set; }
    public int? InstructorId { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsFeatured { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Instructor? Instructor { get; set; }
    public ICollection<WorkshopSession> Sessions { get; set; } = new List<WorkshopSession>();
}
