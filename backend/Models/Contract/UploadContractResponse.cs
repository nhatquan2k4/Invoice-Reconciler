using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Contract
{
    // Response model for contract upload
    public class UploadContractResponse
    {
        // Success message
        public required string Message { get; set; }

        // List of uploaded file IDs
        public required List<string> FileIds { get; set; }
    }
}