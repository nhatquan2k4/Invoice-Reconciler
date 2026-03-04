namespace InvoiceReconciler.Models;
// Response model for API key validatio
public class ValidateApiKeyResponse
{
    // Whether the API key is valid
    public bool Valid { get; set; }

    // Project ID from LlamaIndex Cloud
    public string? ProjectId { get; set; }

    // Organization ID from LlamaIndex Cloud
    public string? OrganizationId { get; set; }

    // Error message if validation failed
    public string? Message { get; set; }
}
