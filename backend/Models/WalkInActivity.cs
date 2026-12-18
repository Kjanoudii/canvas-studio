namespace CanvasStudio.Models;

public class WalkInActivity
{
    public int Id { get; set; }
    public int WalkInRevenueId { get; set; }
    public string ActivityName { get; set; } = "";
    public int Count { get; set; } = 1;
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }

    public WalkInRevenue WalkInRevenue { get; set; } = null!;
}
