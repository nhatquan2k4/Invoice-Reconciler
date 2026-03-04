using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Invoices
{
    // Model for an uploaded invoice fil
    public class UploadInvoiceFile
    {
        // Original file name
        public required string FileName { get; set; }

        // LlamaParse job ID for this file
        public required string JobId { get; set; }
    }
}