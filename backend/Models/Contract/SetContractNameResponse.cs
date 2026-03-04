namespace InvoiceReconciler.Models;
// Response model for setting contract nam
public class SetContractNameResponse
{
    // Whether the operation was successful
    public bool Success { get; set; }

    // Success or error message
    public required string Message { get; set; }
}
