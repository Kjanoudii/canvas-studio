using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace CanvasStudio.Services;

public class PaymentService(IConfiguration config, IHttpClientFactory httpClientFactory)
{
    private readonly string _apiKey = Environment.GetEnvironmentVariable("UPAYMENTS_API_KEY")
        ?? config["UPayments:ApiKey"] ?? "";
    private readonly string _secretKey = Environment.GetEnvironmentVariable("UPAYMENTS_SECRET_KEY")
        ?? config["UPayments:SecretKey"] ?? "";
    private readonly string _baseUrl = Environment.GetEnvironmentVariable("UPAYMENTS_BASE_URL")
        ?? config["UPayments:BaseUrl"] ?? "https://sandboxapi.upayments.com/api/v1";

    public string GenerateHmac(string reference, decimal amount, string currency = "KWD")
    {
        var message = $"{reference}{amount:F3}{currency}";
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(_secretKey));
        return Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(message))).ToLower();
    }

    public async Task<PaymentInitResult> InitiatePayment(PaymentRequest req)
    {
        var payload = new {
            apiKey = _apiKey,
            order = new {
                id = req.Reference,
                reference = req.Reference,
                description = req.Description,
                currency = "KWD",
                amount = req.Amount
            },
            products = new[] {
                new { name = req.Description, quantity = 1, unitPrice = req.Amount, totalPrice = req.Amount }
            },
            customer = new { uniqueId = req.Reference, name = req.CustomerName, email = req.CustomerEmail, mobile = req.CustomerPhone ?? "" },
            returnUrl = req.ReturnUrl,
            cancelUrl = req.CancelUrl,
            notificationUrl = req.WebhookUrl,
            reference = new { id = req.Reference },
            signature = GenerateHmac(req.Reference, req.Amount)
        };

        var client = httpClientFactory.CreateClient();
        var response = await client.PostAsync(
            $"{_baseUrl}/charge",
            new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json"));

        var body = await response.Content.ReadAsStringAsync();
        var json = JsonDocument.Parse(body).RootElement;

        if (!response.IsSuccessStatusCode || json.TryGetProperty("status", out var s) && s.GetString() == "error")
            return new PaymentInitResult(false, null, json.TryGetProperty("message", out var m) ? m.GetString() : "Payment initiation failed.");

        var url = json.GetProperty("data").GetProperty("link").GetString();
        return new PaymentInitResult(true, url, null);
    }

    public record PaymentRequest(
        string Reference, decimal Amount, string Description,
        string CustomerName, string CustomerEmail, string? CustomerPhone,
        string ReturnUrl, string CancelUrl, string WebhookUrl);

    public record PaymentInitResult(bool Success, string? RedirectUrl, string? Error);
}
