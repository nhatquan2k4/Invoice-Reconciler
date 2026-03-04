namespace InvoiceReconciler.Models;
// Response model for pipeline initializatio
public class InitializeResponse
{
    // Success message
    public required string Message { get; set; }

    // Pipeline (index) ID
    public required string IndexId { get; set; }
}
