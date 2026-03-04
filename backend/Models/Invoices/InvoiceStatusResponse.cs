using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Invoices
{
    // Response model for invoice processing statu
    public class InvoiceStatusResponse
    {
        // Job ID
        public required string JobId { get; set; }

        // Processing status (pending, processing, completed, error)
        public required string Status { get; set; }

        // Additional status message
        public string? Message { get; set; }
    }
}