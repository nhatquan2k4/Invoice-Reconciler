using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Contract
{
    // Response model for listing contract
    public class ListContractsResponse
    {
        // List of contracts
        public required List<ContractListItem> Contracts { get; set; }

        // Total number of contracts
        public int Total { get; set; }
    }
}