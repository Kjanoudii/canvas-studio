using CanvasStudio.Data;
using CanvasStudio.Models;
using CanvasStudio.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CanvasStudio.Controllers;

[ApiController]
[Route("api/payment")]
public class PaymentController(AppDbContext db, PaymentService payments, IConfiguration config) : ControllerBase
{
    private string FrontendUrl => Environment.GetEnvironmentVariable("FRONTEND_URL")
        ?? config["Frontend:Url"] ?? "http://localhost:3100";

    // ── Initiate ──────────────────────────────────────────────────

    [HttpPost("order/{orderId:int}")]
    public async Task<IActionResult> PayOrder(int orderId)
    {
        var order = await db.Orders.FindAsync(orderId);
        if (order is null) return NotFound();
        if (order.PaymentStatus == OrderPaymentStatus.Paid)
            return BadRequest(new { message = "Order already paid." });

        var reference = $"ORD-{order.Id}-{Guid.NewGuid().ToString()[..8]}";
        order.PaymentReference = reference;
        await db.SaveChangesAsync();

        var result = await payments.InitiatePayment(new PaymentService.PaymentRequest(
            Reference: reference,
            Amount: order.Total,
            Description: $"Canvas Studio Order #{order.OrderNumber}",
            CustomerName: order.CustomerName,
            CustomerEmail: order.CustomerEmail,
            CustomerPhone: order.CustomerPhone,
            ReturnUrl: $"{FrontendUrl}/shop/confirmation?ref={reference}",
            CancelUrl: $"{FrontendUrl}/shop/cart",
            WebhookUrl: $"{Request.Scheme}://{Request.Host}/api/payment/webhook"));

        if (!result.Success) return BadRequest(new { message = result.Error });
        return Ok(new { redirectUrl = result.RedirectUrl });
    }

    [HttpPost("booking/{bookingId:int}")]
    public async Task<IActionResult> PayBooking(int bookingId)
    {
        var booking = await db.Bookings.Include(b => b.Session).ThenInclude(s => s.Workshop)
            .FirstOrDefaultAsync(b => b.Id == bookingId);
        if (booking is null) return NotFound();
        if (booking.PaymentStatus == BookingPaymentStatus.Paid)
            return BadRequest(new { message = "Booking already paid." });

        var reference = $"BKG-{booking.Id}-{Guid.NewGuid().ToString()[..8]}";
        booking.PaymentReference = reference;
        await db.SaveChangesAsync();

        var result = await payments.InitiatePayment(new PaymentService.PaymentRequest(
            Reference: reference,
            Amount: booking.TotalAmount,
            Description: $"Booking: {booking.Session.Workshop.Title}",
            CustomerName: booking.GuestName,
            CustomerEmail: booking.GuestEmail,
            CustomerPhone: booking.GuestPhone,
            ReturnUrl: $"{FrontendUrl}/workshops/confirmation?ref={reference}",
            CancelUrl: $"{FrontendUrl}/workshops",
            WebhookUrl: $"{Request.Scheme}://{Request.Host}/api/payment/webhook"));

        if (!result.Success) return BadRequest(new { message = result.Error });
        return Ok(new { redirectUrl = result.RedirectUrl });
    }

    // ── Webhook ───────────────────────────────────────────────────

    [HttpPost("webhook")]
    public async Task<IActionResult> Webhook([FromBody] WebhookPayload payload)
    {
        // Verify HMAC
        var expected = payments.GenerateHmac(payload.Reference, payload.Amount);
        if (!string.Equals(expected, payload.Signature, StringComparison.OrdinalIgnoreCase))
            return Unauthorized();

        if (payload.Status != "paid") return Ok();

        // Orders
        var order = await db.Orders.Include(o => o.Items).ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(o => o.PaymentReference == payload.Reference);
        if (order is not null && order.PaymentStatus != OrderPaymentStatus.Paid)
        {
            order.PaymentStatus = OrderPaymentStatus.Paid;
            order.Status = OrderStatus.Confirmed;
            order.UpdatedAt = DateTime.UtcNow;

            // Issue gift cards for gift card products
            foreach (var item in order.Items.Where(i => i.Product.IsGiftCard))
            {
                for (int i = 0; i < item.Quantity; i++)
                {
                    var code = $"CVSS-{Guid.NewGuid().ToString()[..4].ToUpper()}-{Guid.NewGuid().ToString()[..4].ToUpper()}";
                    var card = new GiftCard {
                        Code = code, InitialBalance = item.UnitPrice,
                        Balance = item.UnitPrice, IssuedForOrderId = order.Id
                    };
                    db.GiftCards.Add(card);
                    db.GiftCardTransactions.Add(new GiftCardTransaction {
                        GiftCard = card, Type = GiftCardTransactionType.Issue, Amount = item.UnitPrice,
                        RelatedOrderId = order.Id
                    });
                }
            }

            // Deduct gift card balance used on this order
            if (order.GiftCardCode is not null && order.GiftCardAmount > 0)
            {
                var card = await db.GiftCards.FirstOrDefaultAsync(g => g.Code == order.GiftCardCode);
                if (card is not null)
                {
                    card.Balance -= order.GiftCardAmount;
                    if (card.Balance <= 0) card.Status = GiftCardStatus.Redeemed;
                    db.GiftCardTransactions.Add(new GiftCardTransaction {
                        GiftCardId = card.Id, Type = GiftCardTransactionType.Redeem,
                        Amount = order.GiftCardAmount, RelatedOrderId = order.Id
                    });
                }
            }

            await db.SaveChangesAsync();
        }

        // Bookings
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.PaymentReference == payload.Reference);
        if (booking is not null && booking.PaymentStatus != BookingPaymentStatus.Paid)
        {
            booking.PaymentStatus = BookingPaymentStatus.Paid;
            booking.Status = BookingStatus.Confirmed;
            booking.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();
        }

        return Ok();
    }

    // ── Browser callback (idempotent — webhook is authoritative) ──

    [HttpGet("confirm")]
    public async Task<IActionResult> Confirm([FromQuery] string ref_)
    {
        var order = await db.Orders.FirstOrDefaultAsync(o => o.PaymentReference == ref_);
        if (order is not null) return Ok(new { type = "order", id = order.Id, status = order.PaymentStatus.ToString() });

        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.PaymentReference == ref_);
        if (booking is not null) return Ok(new { type = "booking", id = booking.Id, status = booking.PaymentStatus.ToString() });

        return NotFound();
    }

    public record WebhookPayload(string Reference, decimal Amount, string Status, string Signature);
}
