namespace InvoiceReconciler.Models;

public class ReconciliationResult
{
    public string JobId { get; set; } = "";
    public string CompanyName { get; set; } = "";
    public string ContractId { get; set; } = "";
    public string ContractName { get; set; } = "";
    public string InvoiceMarkdown { get; set; } = "";
    public List<Dictionary<string, object>> Discrepancies { get; set; } = new();
    public string ReconciliationSummary { get; set; } = "";
    public bool HasIssues { get; set; }
    public string? Error { get; set; }
}
