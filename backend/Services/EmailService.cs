using CanvasStudio.Models;
using MailKit.Net.Smtp;
using MimeKit;

namespace CanvasStudio.Services;

public class EmailService(IConfiguration config, ILogger<EmailService> logger)
{
    private readonly string _host = Environment.GetEnvironmentVariable("SMTP_HOST") ?? config["Smtp:Host"] ?? "";
    private readonly int _port = int.Parse(Environment.GetEnvironmentVariable("SMTP_PORT") ?? config["Smtp:Port"] ?? "587");
    private readonly string _user = Environment.GetEnvironmentVariable("SMTP_USER") ?? config["Smtp:User"] ?? "";
    private readonly string _pass = Environment.GetEnvironmentVariable("SMTP_PASS") ?? config["Smtp:Pass"] ?? "";
    private readonly string _fromName = Environment.GetEnvironmentVariable("SMTP_FROM_NAME") ?? config["Smtp:FromName"] ?? "Canvas Studio";
    private readonly string _fromAddress = Environment.GetEnvironmentVariable("SMTP_FROM_ADDRESS") ?? config["Smtp:FromAddress"] ?? "hello@canvasstudio.com";

    private async Task Send(string toName, string toEmail, string subject, string htmlBody)
    {
        if (string.IsNullOrEmpty(_host))
        {
            logger.LogWarning("SMTP not configured — skipping email to {Email}", toEmail);
            return;
        }

        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(_fromName, _fromAddress));
        message.To.Add(new MailboxAddress(toName, toEmail));
        message.Subject = subject;
        message.Body = new TextPart("html") { Text = htmlBody };

        using var client = new MailKit.Net.Smtp.SmtpClient();
        await client.ConnectAsync(_host, _port, MailKit.Security.SecureSocketOptions.StartTls);
        await client.AuthenticateAsync(_user, _pass);
        await client.SendAsync(message);
        await client.DisconnectAsync(true);
    }

    public Task SendBookingConfirmation(Booking booking, WorkshopSession session, Workshop workshop) =>
        Send(booking.GuestName, booking.GuestEmail,
            $"Your booking is confirmed — {workshop.Title}",
            $"""
            <h2>Booking Confirmed</h2>
            <p>Hi {booking.GuestName},</p>
            <p>Your booking for <strong>{workshop.Title}</strong> on <strong>{session.StartsAt:dddd, MMMM d yyyy 'at' h:mm tt}</strong> is confirmed.</p>
            <p>Spots booked: {booking.Quantity}<br>Total paid: {booking.TotalAmount:F3} KWD</p>
            <p>See you there!</p>
            <p>— Canvas Studio</p>
            """);

    public Task SendOrderConfirmation(Order order) =>
        Send(order.CustomerName, order.CustomerEmail,
            $"Order confirmed — #{order.OrderNumber}",
            $"""
            <h2>Order Confirmed</h2>
            <p>Hi {order.CustomerName},</p>
            <p>Thank you for your order <strong>#{order.OrderNumber}</strong>.</p>
            <p>Total: {order.Total:F3} KWD</p>
            <p>We'll be in touch when your order is ready.</p>
            <p>— Canvas Studio</p>
            """);

    public Task SendGiftCardIssuance(string toName, string toEmail, string code, decimal balance) =>
        Send(toName, toEmail,
            "Your Canvas Studio gift card",
            $"""
            <h2>Your Gift Card</h2>
            <p>Hi {toName},</p>
            <p>Here is your Canvas Studio gift card:</p>
            <h3 style="font-family:monospace">{code}</h3>
            <p>Balance: {balance:F3} KWD</p>
            <p>Use it at checkout on our website.</p>
            <p>— Canvas Studio</p>
            """);

    public Task SendPrivateEventReceived(PrivateEvent ev, PrivateEventPackage package) =>
        Send(ev.ContactName, ev.ContactEmail,
            "We received your private event inquiry",
            $"""
            <h2>Inquiry Received</h2>
            <p>Hi {ev.ContactName},</p>
            <p>Thank you for your interest in <strong>{package.Name}</strong>.</p>
            <p>We'll review your inquiry and get back to you within 2 business days.</p>
            <p>— Canvas Studio</p>
            """);
}
