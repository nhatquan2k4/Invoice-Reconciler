using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Contract
{
    // Model for a single contract in the lis
    public class ContractListItem
    {
        // Contract document ID
        public required string Id { get; set; }

        // Contract file name
        public required string Name { get; set; }

        // Additional metadata
        public Dictionary<string, object> Metadata { get; set; } = new();
    }
}