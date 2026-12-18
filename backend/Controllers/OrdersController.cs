using System.Security.Claims;
using CanvasStudio.Data;
using CanvasStudio.Models;
using CanvasStudio.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CanvasStudio.Controllers;

[ApiController]
[Route("api/orders")]
public class OrdersController(AppDbContext db, InvoiceService invoices) : ControllerBase
{
    public record CartItem(int ProductId, int Quantity);
    public record CreateOrderRequest(
        string CustomerName, string CustomerEmail, string? CustomerPhone,
        List<CartItem> Items, string? DiscountCode, string? GiftCardCode);

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateOrderRequest req)
    {
        if (!req.Items.Any()) return BadRequest(new { message = "Order must contain at least one item." });

        var productIds = req.Items.Select(i => i.ProductId).ToList();
        var products = await db.Products.Where(p => productIds.Contains(p.Id) && p.IsActive).ToListAsync();

        if (products.Count != req.Items.Count)
            return BadRequest(new { message = "One or more products not found." });

        // Build line items
        var items = req.Items.Select(i => {
            var product = products.First(p => p.Id == i.ProductId);
            return new OrderItem {
                ProductId = i.ProductId,
                ProductName = product.Name,
                UnitPrice = product.Price,
                Quantity = i.Quantity,
                LineTotal = product.Price * i.Quantity
            };
        }).ToList();

        decimal subtotal = items.Sum(i => i.LineTotal);
        decimal discount = 0;

        // Discount code
        if (req.DiscountCode is not null)
        {
            var code = await db.DiscountCodes.FirstOrDefaultAsync(d =>
                d.Code == req.DiscountCode.ToUpper() && d.IsActive &&
                (d.ExpiresAt == null || d.ExpiresAt > DateTime.UtcNow) &&
                (d.UsageLimit == null || d.UsageCount < d.UsageLimit));

            if (code is null) return BadRequest(new { message = "Invalid or expired discount code." });
            if (code.MinOrderAmount.HasValue && subtotal < code.MinOrderAmount)
                return BadRequest(new { message = $"Minimum order amount is {code.MinOrderAmount:F3} KWD." });

            discount = code.Type == DiscountType.Fixed
                ? code.Value
                : Math.Round(subtotal * code.Value / 100, 3);
        }

        // Gift card
        decimal giftCardAmount = 0;
        GiftCard? giftCard = null;
        if (req.GiftCardCode is not null)
        {
            giftCard = await db.GiftCards.FirstOrDefaultAsync(g =>
                g.Code == req.GiftCardCode.ToUpper() && g.Status == GiftCardStatus.Active);
            if (giftCard is null) return BadRequest(new { message = "Invalid or expired gift card." });
            giftCardAmount = Math.Min(giftCard.Balance, subtotal - discount);
        }

        decimal total = Math.Max(0, subtotal - discount - giftCardAmount);

        int? userId = null;
        if (User.Identity?.IsAuthenticated == true)
        {
            var sub = User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);
            if (sub is not null) userId = int.Parse(sub);
        }

        var orderNumber = $"CS-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString()[..6].ToUpper()}";

        var order = new Order {
            OrderNumber = orderNumber,
            UserId = userId,
            CustomerName = req.CustomerName,
            CustomerEmail = req.CustomerEmail,
            CustomerPhone = req.CustomerPhone,
            Items = items,
            Subtotal = subtotal,
            Discount = discount + giftCardAmount,
            Total = total,
            DiscountCode = req.DiscountCode?.ToUpper(),
            GiftCardCode = req.GiftCardCode?.ToUpper(),
            GiftCardAmount = giftCardAmount,
            Status = OrderStatus.Pending,
            PaymentStatus = total == 0 ? OrderPaymentStatus.Paid : OrderPaymentStatus.Unpaid
        };
        db.Orders.Add(order);
        await db.SaveChangesAsync();

        return Ok(new { order.Id, order.OrderNumber, order.Total, order.PaymentStatus });
    }

    [HttpGet]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public async Task<IActionResult> List(
        [FromQuery] OrderStatus? status, [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
    {
        var query = db.Orders.Include(o => o.Items).AsQueryable();
        if (status.HasValue) query = query.Where(o => o.Status == status.Value);

        var total = await query.CountAsync();
        var orders = await query
            .OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(o => new {
                o.Id, o.OrderNumber, o.CustomerName, o.CustomerEmail,
                o.Subtotal, o.Discount, o.Total, o.Status, o.PaymentStatus, o.CreatedAt,
                itemCount = o.Items.Count
            }).ToListAsync();

        return Ok(new { total, page, pageSize, orders });
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public async Task<IActionResult> Get(int id)
    {
        var o = await db.Orders.Include(o => o.Items).ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(o => o.Id == id);
        if (o is null) return NotFound();
        return Ok(o);
    }

    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateOrderStatusRequest req)
    {
        var o = await db.Orders.FindAsync(id);
        if (o is null) return NotFound();
        o.Status = req.Status;
        o.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(new { o.Id, o.Status });
    }

    [HttpGet("{id:int}/invoice")]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public async Task<IActionResult> Invoice(int id)
    {
        var o = await db.Orders.Include(o => o.Items).ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(o => o.Id == id);
        if (o is null) return NotFound();
        var pdf = invoices.GenerateOrderInvoice(o);
        return File(pdf, "application/pdf", $"order-{o.OrderNumber}.pdf");
    }

    public record UpdateOrderStatusRequest(OrderStatus Status);
}
