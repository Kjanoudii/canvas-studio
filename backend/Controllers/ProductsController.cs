using CanvasStudio.Data;
using CanvasStudio.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CanvasStudio.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? category, [FromQuery] bool? featured)
    {
        var query = db.Products.Include(p => p.Category).Where(p => p.IsActive);
        if (category is not null) query = query.Where(p => p.Category != null && p.Category.Slug == category);
        if (featured == true) query = query.Where(p => p.IsFeatured);

        return Ok(await query.OrderByDescending(p => p.IsFeatured).ThenBy(p => p.Name)
            .Select(p => new {
                p.Id, p.Name, p.Slug, p.Description, p.ImageKey, p.Price, p.Stock,
                p.IsFeatured, p.IsGiftCard,
                category = p.Category == null ? null : new { p.Category.Id, p.Category.Name, p.Category.Slug }
            }).ToListAsync());
    }

    [HttpGet("{slug}")]
    public async Task<IActionResult> Get(string slug)
    {
        var p = await db.Products.Include(p => p.Category)
            .FirstOrDefaultAsync(p => p.Slug == slug && p.IsActive);
        if (p is null) return NotFound();
        return Ok(p);
    }

    [HttpGet("categories")]
    public async Task<IActionResult> Categories() =>
        Ok(await db.Categories.Where(c => c.IsActive).OrderBy(c => c.SortOrder).ToListAsync());

    [HttpPost]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Create([FromBody] ProductUpsertRequest req)
    {
        if (await db.Products.AnyAsync(p => p.Slug == req.Slug))
            return Conflict(new { message = "Slug already in use." });

        var product = new Product {
            Name = req.Name, Slug = req.Slug, Description = req.Description,
            ImageKey = req.ImageKey, Price = req.Price, Stock = req.Stock,
            CategoryId = req.CategoryId, IsActive = req.IsActive,
            IsFeatured = req.IsFeatured, IsGiftCard = req.IsGiftCard
        };
        db.Products.Add(product);
        await db.SaveChangesAsync();
        return Ok(product);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Update(int id, [FromBody] ProductUpsertRequest req)
    {
        var p = await db.Products.FindAsync(id);
        if (p is null) return NotFound();
        p.Name = req.Name; p.Slug = req.Slug; p.Description = req.Description;
        p.ImageKey = req.ImageKey; p.Price = req.Price; p.Stock = req.Stock;
        p.CategoryId = req.CategoryId; p.IsActive = req.IsActive;
        p.IsFeatured = req.IsFeatured; p.IsGiftCard = req.IsGiftCard;
        p.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(p);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var p = await db.Products.FindAsync(id);
        if (p is null) return NotFound();
        p.IsActive = false;
        await db.SaveChangesAsync();
        return NoContent();
    }

    public record ProductUpsertRequest(string Name, string Slug, string? Description, string? ImageKey,
        decimal Price, int Stock, int? CategoryId, bool IsActive, bool IsFeatured, bool IsGiftCard);
}
