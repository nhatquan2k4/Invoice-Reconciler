using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Contract
{
    // Request model for setting contract nam
    public class SetContractNameRequest
    {
        // Document ID
        public required string DocumentId { get; set; }

        // New name for the contract
        public required string Name { get; set; }
    }
}