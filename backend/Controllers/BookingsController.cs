using System.Security.Claims;
using CanvasStudio.Data;
using CanvasStudio.Models;
using CanvasStudio.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CanvasStudio.Controllers;

[ApiController]
[Route("api/bookings")]
public class BookingsController(AppDbContext db, InvoiceService invoices) : ControllerBase
{
    public record CreateBookingRequest(
        int SessionId, string GuestName, string GuestEmail, string? GuestPhone, int Quantity);

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateBookingRequest req)
    {
        var session = await db.WorkshopSessions
            .Include(s => s.Bookings)
            .Include(s => s.Workshop)
            .FirstOrDefaultAsync(s => s.Id == req.SessionId && s.IsPublished);

        if (session is null) return NotFound(new { message = "Session not found." });

        var available = session.Capacity - session.Bookings.Count(b => b.Status != BookingStatus.Cancelled);
        if (req.Quantity > available)
            return BadRequest(new { message = $"Only {available} spot(s) remaining." });

        int? userId = null;
        if (User.Identity?.IsAuthenticated == true)
        {
            var sub = User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);
            if (sub is not null) userId = int.Parse(sub);
        }

        var booking = new Booking
        {
            WorkshopSessionId = req.SessionId,
            UserId = userId,
            GuestName = req.GuestName,
            GuestEmail = req.GuestEmail,
            GuestPhone = req.GuestPhone,
            Quantity = req.Quantity,
            TotalAmount = session.Workshop.Price * req.Quantity,
            Status = BookingStatus.Pending,
            PaymentStatus = BookingPaymentStatus.Unpaid
        };
        db.Bookings.Add(booking);
        await db.SaveChangesAsync();

        return Ok(new { booking.Id, booking.TotalAmount, booking.Status });
    }

    // ── Admin ────────────────────────────────────────────────────

    [HttpGet]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public async Task<IActionResult> List(
        [FromQuery] int? sessionId, [FromQuery] BookingStatus? status,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
    {
        var query = db.Bookings
            .Include(b => b.Session).ThenInclude(s => s.Workshop)
            .AsQueryable();

        if (sessionId.HasValue) query = query.Where(b => b.WorkshopSessionId == sessionId.Value);
        if (status.HasValue) query = query.Where(b => b.Status == status.Value);

        var total = await query.CountAsync();
        var bookings = await query
            .OrderByDescending(b => b.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(b => new {
                b.Id, b.GuestName, b.GuestEmail, b.GuestPhone, b.Quantity,
                b.TotalAmount, b.Status, b.PaymentStatus, b.PaymentReference, b.CreatedAt,
                session = new { b.Session.Id, b.Session.StartsAt, workshop = b.Session.Workshop.Title }
            })
            .ToListAsync();

        return Ok(new { total, page, pageSize, bookings });
    }

    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusRequest req)
    {
        var booking = await db.Bookings.FindAsync(id);
        if (booking is null) return NotFound();
        booking.Status = req.Status;
        booking.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(new { booking.Id, booking.Status });
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public async Task<IActionResult> Get(int id)
    {
        var b = await db.Bookings
            .Include(b => b.Session).ThenInclude(s => s.Workshop).ThenInclude(w => w.Instructor)
            .FirstOrDefaultAsync(b => b.Id == id);
        if (b is null) return NotFound();
        return Ok(b);
    }

    [HttpGet("{id:int}/invoice")]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public async Task<IActionResult> Invoice(int id)
    {
        var b = await db.Bookings
            .Include(b => b.Session).ThenInclude(s => s.Workshop)
            .FirstOrDefaultAsync(b => b.Id == id);
        if (b is null) return NotFound();
        var pdf = invoices.GenerateBookingInvoice(b, b.Session, b.Session.Workshop);
        return File(pdf, "application/pdf", $"booking-{b.Id:D6}.pdf");
    }

    public record UpdateStatusRequest(BookingStatus Status);
}
