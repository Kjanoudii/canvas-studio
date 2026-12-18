using CanvasStudio.Data;
using CanvasStudio.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CanvasStudio.Controllers;

[ApiController]
[Route("api/instructors")]
public class InstructorsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List() =>
        Ok(await db.Instructors.Where(i => i.IsActive)
            .OrderBy(i => i.Name).ToListAsync());

    [HttpPost]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Create([FromBody] InstructorRequest req)
    {
        var instructor = new Instructor { Name = req.Name, Bio = req.Bio, ImageKey = req.ImageKey };
        db.Instructors.Add(instructor);
        await db.SaveChangesAsync();
        return Ok(instructor);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Update(int id, [FromBody] InstructorRequest req)
    {
        var i = await db.Instructors.FindAsync(id);
        if (i is null) return NotFound();
        i.Name = req.Name; i.Bio = req.Bio; i.ImageKey = req.ImageKey;
        await db.SaveChangesAsync();
        return Ok(i);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var i = await db.Instructors.FindAsync(id);
        if (i is null) return NotFound();
        i.IsActive = false;
        await db.SaveChangesAsync();
        return NoContent();
    }

    public record InstructorRequest(string Name, string? Bio, string? ImageKey);
}
