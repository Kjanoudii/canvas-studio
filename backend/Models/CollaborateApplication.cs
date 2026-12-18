namespace CanvasStudio.Models;

public enum ApplicationStatus { New, Reviewing, Accepted, Rejected }

public class CollaborateApplication
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string? Phone { get; set; }
    public string Discipline { get; set; } = "";
    public string? Portfolio { get; set; }
    public string Message { get; set; } = "";
    public ApplicationStatus Status { get; set; } = ApplicationStatus.New;
    public string? AdminNotes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
