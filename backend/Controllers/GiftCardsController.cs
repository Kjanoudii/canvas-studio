using CanvasStudio.Data;
using CanvasStudio.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CanvasStudio.Controllers;

[ApiController]
[Route("api/gift-cards")]
public class GiftCardsController(AppDbContext db) : ControllerBase
{
    [HttpGet("check/{code}")]
    public async Task<IActionResult> Check(string code)
    {
        var card = await db.GiftCards.FirstOrDefaultAsync(g =>
            g.Code == code.ToUpper() && g.Status == GiftCardStatus.Active);
        if (card is null) return NotFound(new { message = "Gift card not found or inactive." });
        return Ok(new { card.Code, card.Balance, card.ExpiresAt });
    }

    [HttpGet]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> List()
    {
        var cards = await db.GiftCards
            .Include(g => g.Transactions)
            .OrderByDescending(g => g.CreatedAt)
            .ToListAsync();
        return Ok(cards);
    }

    [HttpPost("issue")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Issue([FromBody] IssueRequest req)
    {
        var code = $"CVSS-{Guid.NewGuid().ToString()[..4].ToUpper()}-{Guid.NewGuid().ToString()[..4].ToUpper()}";
        var card = new GiftCard {
            Code = code,
            InitialBalance = req.Amount,
            Balance = req.Amount,
            ExpiresAt = req.ExpiresAt
        };
        db.GiftCards.Add(card);
        db.GiftCardTransactions.Add(new GiftCardTransaction {
            GiftCard = card, Type = GiftCardTransactionType.Issue, Amount = req.Amount
        });
        await db.SaveChangesAsync();
        return Ok(card);
    }

    public record IssueRequest(decimal Amount, DateTime? ExpiresAt);
}
