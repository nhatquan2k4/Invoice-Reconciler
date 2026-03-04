using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Invoices
{
    // Response model for invoice uploa
    public class UploadInvoiceResponse
    {
        // Success message
        public required string Message { get; set; }

        // List of uploaded files with job IDs
        public required List<UploadInvoiceFile> Files { get; set; }
    }
}