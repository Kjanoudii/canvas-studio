using CanvasStudio.Data;
using CanvasStudio.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CanvasStudio.Controllers;

[ApiController]
[Route("api/workshops")]
public class WorkshopsController(AppDbContext db) : ControllerBase
{
    // ── Public ──────────────────────────────────────────────────

    [HttpGet]
    public async Task<IActionResult> List()
    {
        var workshops = await db.Workshops
            .Where(w => w.IsActive)
            .Include(w => w.Instructor)
            .Include(w => w.Sessions.Where(s => s.IsPublished && s.StartsAt > DateTime.UtcNow))
            .OrderByDescending(w => w.IsFeatured)
            .ThenBy(w => w.Title)
            .Select(w => new {
                w.Id, w.Title, w.Description, w.ImageKey, w.Price,
                w.DurationMinutes, w.IsFeatured,
                instructor = w.Instructor == null ? null : new { w.Instructor.Id, w.Instructor.Name, w.Instructor.ImageKey },
                upcomingSessions = w.Sessions.Count(s => s.IsPublished && s.StartsAt > DateTime.UtcNow)
            })
            .ToListAsync();

        return Ok(workshops);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var w = await db.Workshops
            .Include(w => w.Instructor)
            .Include(w => w.Sessions.Where(s => s.IsPublished && s.StartsAt > DateTime.UtcNow))
                .ThenInclude(s => s.Bookings)
            .FirstOrDefaultAsync(w => w.Id == id && w.IsActive);

        if (w is null) return NotFound();

        return Ok(new {
            w.Id, w.Title, w.Description, w.ImageKey, w.Price, w.DurationMinutes, w.IsFeatured,
            instructor = w.Instructor == null ? null : new { w.Instructor.Id, w.Instructor.Name, w.Instructor.Bio, w.Instructor.ImageKey },
            sessions = w.Sessions.Select(s => new {
                s.Id, s.StartsAt, s.EndsAt, s.Capacity,
                booked = s.Bookings.Count(b => b.Status != BookingStatus.Cancelled),
                available = s.Capacity - s.Bookings.Count(b => b.Status != BookingStatus.Cancelled)
            })
        });
    }

    [HttpGet("sessions")]
    public async Task<IActionResult> Sessions([FromQuery] int? workshopId, [FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var query = db.WorkshopSessions
            .Include(s => s.Workshop)
            .Include(s => s.Bookings)
            .Where(s => s.IsPublished && s.StartsAt > (from ?? DateTime.UtcNow));

        if (workshopId.HasValue) query = query.Where(s => s.WorkshopId == workshopId.Value);
        if (to.HasValue) query = query.Where(s => s.StartsAt <= to.Value);

        var sessions = await query
            .OrderBy(s => s.StartsAt)
            .Select(s => new {
                s.Id, s.StartsAt, s.EndsAt, s.Capacity,
                booked = s.Bookings.Count(b => b.Status != BookingStatus.Cancelled),
                workshop = new { s.Workshop.Id, s.Workshop.Title, s.Workshop.Price, s.Workshop.ImageKey }
            })
            .ToListAsync();

        return Ok(sessions);
    }

    // ── Admin ────────────────────────────────────────────────────

    [HttpGet("admin")]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public async Task<IActionResult> AdminList()
    {
        var workshops = await db.Workshops
            .Include(w => w.Instructor)
            .Include(w => w.Sessions)
            .OrderByDescending(w => w.CreatedAt)
            .ToListAsync();

        return Ok(workshops.Select(w => new {
            w.Id, w.Title, w.Price, w.DurationMinutes, w.IsActive, w.IsFeatured,
            w.ImageKey, w.CreatedAt,
            instructor = w.Instructor == null ? null : new { w.Instructor.Id, w.Instructor.Name },
            sessionsCount = w.Sessions.Count,
            upcomingSessions = w.Sessions.Count(s => s.StartsAt > DateTime.UtcNow)
        }));
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Create([FromBody] WorkshopUpsertRequest req)
    {
        var workshop = new Workshop {
            Title = req.Title, Description = req.Description, ImageKey = req.ImageKey,
            Price = req.Price, DurationMinutes = req.DurationMinutes,
            InstructorId = req.InstructorId, IsActive = req.IsActive, IsFeatured = req.IsFeatured
        };
        db.Workshops.Add(workshop);
        await db.SaveChangesAsync();
        return Ok(workshop);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Update(int id, [FromBody] WorkshopUpsertRequest req)
    {
        var w = await db.Workshops.FindAsync(id);
        if (w is null) return NotFound();
        w.Title = req.Title; w.Description = req.Description; w.ImageKey = req.ImageKey;
        w.Price = req.Price; w.DurationMinutes = req.DurationMinutes;
        w.InstructorId = req.InstructorId; w.IsActive = req.IsActive; w.IsFeatured = req.IsFeatured;
        w.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(w);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var w = await db.Workshops.FindAsync(id);
        if (w is null) return NotFound();
        w.IsActive = false;
        await db.SaveChangesAsync();
        return NoContent();
    }

    // ── Sessions (admin) ─────────────────────────────────────────

    [HttpPost("{workshopId:int}/sessions")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> AddSession(int workshopId, [FromBody] SessionUpsertRequest req)
    {
        if (!await db.Workshops.AnyAsync(w => w.Id == workshopId)) return NotFound();
        var session = new WorkshopSession {
            WorkshopId = workshopId, StartsAt = req.StartsAt, EndsAt = req.EndsAt,
            Capacity = req.Capacity, IsPublished = req.IsPublished
        };
        db.WorkshopSessions.Add(session);
        await db.SaveChangesAsync();
        return Ok(session);
    }

    [HttpPut("sessions/{id:int}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> UpdateSession(int id, [FromBody] SessionUpsertRequest req)
    {
        var s = await db.WorkshopSessions.FindAsync(id);
        if (s is null) return NotFound();
        s.StartsAt = req.StartsAt; s.EndsAt = req.EndsAt;
        s.Capacity = req.Capacity; s.IsPublished = req.IsPublished;
        await db.SaveChangesAsync();
        return Ok(s);
    }

    [HttpDelete("sessions/{id:int}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> DeleteSession(int id)
    {
        var s = await db.WorkshopSessions.FindAsync(id);
        if (s is null) return NotFound();
        db.WorkshopSessions.Remove(s);
        await db.SaveChangesAsync();
        return NoContent();
    }

    public record WorkshopUpsertRequest(string Title, string? Description, string? ImageKey,
        decimal Price, int DurationMinutes, int? InstructorId, bool IsActive, bool IsFeatured);
    public record SessionUpsertRequest(DateTime StartsAt, DateTime EndsAt, int Capacity, bool IsPublished);
}
