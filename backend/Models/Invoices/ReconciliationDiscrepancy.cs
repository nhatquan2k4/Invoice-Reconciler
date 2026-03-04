using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Invoices
{
    // Model for a single discrepancy found during reconciliatio
    public class ReconciliationDiscrepancy
    {
        // Type of discrepancy
        public required string Type { get; set; }

        // Description of the discrepancy
        public required string Description { get; set; }

        // Severity level (low, medium, high)
        public required string Severity { get; set; }
    }
}