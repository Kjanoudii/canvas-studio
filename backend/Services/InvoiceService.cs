using CanvasStudio.Models;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace CanvasStudio.Services;

public class InvoiceService
{
    static InvoiceService() => QuestPDF.Settings.License = LicenseType.Community;

    public byte[] GenerateOrderInvoice(Order order)
    {
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(40);
                page.DefaultTextStyle(t => t.FontSize(11).FontFamily("Arial"));

                page.Header().Column(col =>
                {
                    col.Item().Row(row =>
                    {
                        row.RelativeItem().Text("Canvas Studio").FontSize(22).Bold();
                        row.ConstantItem(200).AlignRight().Column(c =>
                        {
                            c.Item().Text("INVOICE").FontSize(16).Bold();
                            c.Item().Text($"#{order.OrderNumber}");
                            c.Item().Text(order.CreatedAt.ToString("MMMM d, yyyy"));
                        });
                    });
                    col.Item().PaddingVertical(8).LineHorizontal(1);
                });

                page.Content().Column(col =>
                {
                    col.Item().PaddingVertical(12).Column(c =>
                    {
                        c.Item().Text("Bill to:").Bold();
                        c.Item().Text(order.CustomerName);
                        c.Item().Text(order.CustomerEmail);
                        if (order.CustomerPhone is not null) c.Item().Text(order.CustomerPhone);
                    });

                    col.Item().Table(table =>
                    {
                        table.ColumnsDefinition(cols =>
                        {
                            cols.RelativeColumn(4);
                            cols.RelativeColumn(1);
                            cols.RelativeColumn(2);
                            cols.RelativeColumn(2);
                        });

                        table.Header(h =>
                        {
                            h.Cell().Text("Item").Bold();
                            h.Cell().AlignCenter().Text("Qty").Bold();
                            h.Cell().AlignRight().Text("Unit Price").Bold();
                            h.Cell().AlignRight().Text("Total").Bold();
                        });

                        foreach (var item in order.Items)
                        {
                            table.Cell().Text(item.ProductName);
                            table.Cell().AlignCenter().Text(item.Quantity.ToString());
                            table.Cell().AlignRight().Text($"{item.UnitPrice:F3} KWD");
                            table.Cell().AlignRight().Text($"{item.LineTotal:F3} KWD");
                        }
                    });

                    col.Item().PaddingTop(16).AlignRight().Column(c =>
                    {
                        c.Item().Text($"Subtotal: {order.Subtotal:F3} KWD");
                        if (order.Discount > 0) c.Item().Text($"Discount: -{order.Discount:F3} KWD");
                        c.Item().Text($"Total: {order.Total:F3} KWD").Bold().FontSize(14);
                    });
                });

                page.Footer().AlignCenter().Text("Canvas Studio · hello@canvasstudio.com");
            });
        }).GeneratePdf();
    }

    public byte[] GenerateBookingInvoice(Booking booking, WorkshopSession session, Workshop workshop)
    {
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(40);
                page.DefaultTextStyle(t => t.FontSize(11).FontFamily("Arial"));

                page.Header().Column(col =>
                {
                    col.Item().Row(row =>
                    {
                        row.RelativeItem().Text("Canvas Studio").FontSize(22).Bold();
                        row.ConstantItem(200).AlignRight().Column(c =>
                        {
                            c.Item().Text("BOOKING RECEIPT").FontSize(14).Bold();
                            c.Item().Text($"Ref #{booking.Id:D6}");
                            c.Item().Text(booking.CreatedAt.ToString("MMMM d, yyyy"));
                        });
                    });
                    col.Item().PaddingVertical(8).LineHorizontal(1);
                });

                page.Content().Column(col =>
                {
                    col.Item().PaddingVertical(12).Column(c =>
                    {
                        c.Item().Text(workshop.Title).Bold().FontSize(14);
                        c.Item().Text($"Date: {session.StartsAt:dddd, MMMM d yyyy 'at' h:mm tt}");
                        c.Item().Text($"Duration: {workshop.DurationMinutes} minutes");
                    });

                    col.Item().PaddingVertical(8).Column(c =>
                    {
                        c.Item().Text("Guest details:").Bold();
                        c.Item().Text(booking.GuestName);
                        c.Item().Text(booking.GuestEmail);
                        if (booking.GuestPhone is not null) c.Item().Text(booking.GuestPhone);
                    });

                    col.Item().PaddingTop(16).AlignRight().Column(c =>
                    {
                        c.Item().Text($"Spots: {booking.Quantity}");
                        c.Item().Text($"Price per spot: {workshop.Price:F3} KWD");
                        c.Item().Text($"Total: {booking.TotalAmount:F3} KWD").Bold().FontSize(14);
                    });
                });

                page.Footer().AlignCenter().Text("Canvas Studio · hello@canvasstudio.com");
            });
        }).GeneratePdf();
    }
}
