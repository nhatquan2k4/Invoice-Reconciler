using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Reconciliation
{
    public class ReconciliationState
    {
        public string JobId { get; set; } = "";
        public string ApiKey { get; set; } = "";
        public string ProjectId { get; set; } = "";
        public string OrganizationId { get; set; } = "";
        public string IndexId { get; set; } = "";
        public string InvoiceMarkdown { get; set; } = "";
        public string CompanyName { get; set; } = "";
        public string ContractId { get; set; } = "";
        public string ContractText { get; set; } = "";
        public string ContractName { get; set; } = "";
        public List<Dictionary<string, object>> Discrepancies { get; set; } = new();
        public string ReconciliationSummary { get; set; } = "";
        public bool HasIssues { get; set; }
        public string? Error { get; set; }
    }
}