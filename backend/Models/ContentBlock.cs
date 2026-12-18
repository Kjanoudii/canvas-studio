namespace CanvasStudio.Models;

public class ContentBlock
{
    public int Id { get; set; }
    public string Key { get; set; } = "";
    public string? Title { get; set; }
    public string? Body { get; set; }
    public string? ImageKey { get; set; }
    public string? LinkUrl { get; set; }
    public string? LinkLabel { get; set; }
    public int SortOrder { get; set; } = 0;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
