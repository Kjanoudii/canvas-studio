using CanvasStudio.Data;
using CanvasStudio.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CanvasStudio.Controllers;

[ApiController]
[Route("api/discount-codes")]
[Authorize(Roles = "Admin,Manager")]
public class DiscountCodesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List() =>
        Ok(await db.DiscountCodes.OrderByDescending(d => d.CreatedAt).ToListAsync());

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] DiscountCodeRequest req)
    {
        if (await db.DiscountCodes.AnyAsync(d => d.Code == req.Code.ToUpper()))
            return Conflict(new { message = "Code already exists." });

        var code = new DiscountCode {
            Code = req.Code.ToUpper(), Type = req.Type, Value = req.Value,
            MinOrderAmount = req.MinOrderAmount, UsageLimit = req.UsageLimit,
            ExpiresAt = req.ExpiresAt, IsActive = req.IsActive
        };
        db.DiscountCodes.Add(code);
        await db.SaveChangesAsync();
        return Ok(code);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] DiscountCodeRequest req)
    {
        var code = await db.DiscountCodes.FindAsync(id);
        if (code is null) return NotFound();
        code.Code = req.Code.ToUpper(); code.Type = req.Type; code.Value = req.Value;
        code.MinOrderAmount = req.MinOrderAmount; code.UsageLimit = req.UsageLimit;
        code.ExpiresAt = req.ExpiresAt; code.IsActive = req.IsActive;
        await db.SaveChangesAsync();
        return Ok(code);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var code = await db.DiscountCodes.FindAsync(id);
        if (code is null) return NotFound();
        db.DiscountCodes.Remove(code);
        await db.SaveChangesAsync();
        return NoContent();
    }

    public record DiscountCodeRequest(string Code, DiscountType Type, decimal Value,
        decimal? MinOrderAmount, int? UsageLimit, DateTime? ExpiresAt, bool IsActive);
}
