namespace InvoiceReconciler.Models;
// Response model for invoice reconciliatio
public class ReconcileInvoiceResponse
{
    // Invoice job ID
    public required string JobId { get; set; }

    // Company name extracted from invoice
    public required string CompanyName { get; set; }

    // Matching contract document ID
    public required string ContractId { get; set; }

    // Contract file name
    public string? ContractName { get; set; }

    // Parsed invoice content in markdown
    public required string InvoiceMarkdown { get; set; }

    // List of discrepancies found
    public List<Dictionary<string, object>> Discrepancies { get; set; } = new();

    // Summary of reconciliation results
    public required string ReconciliationSummary { get; set; }

    // Whether any issues were found
    public bool HasIssues { get; set; }
}
