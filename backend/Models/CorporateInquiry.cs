namespace CanvasStudio.Models;

public class CorporateInquiry
{
    public int Id { get; set; }
    public string ContactName { get; set; } = "";
    public string Email { get; set; } = "";
    public string? Phone { get; set; }
    public string CompanyName { get; set; } = "";
    public string? Industry { get; set; }
    public int? TeamSize { get; set; }
    public string Message { get; set; } = "";
    public ApplicationStatus Status { get; set; } = ApplicationStatus.New;
    public string? AdminNotes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
