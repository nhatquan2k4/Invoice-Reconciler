using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using InvoiceReconciler.Models;

namespace InvoiceReconciler.Interface
{
    public interface IReconciliationWorkflowInterface
    {
        Task<ReconciliationResult> RunReconciliationAsync(string jobId, string apiKey, string projectId, string organizationId, string indexId);
    }
}