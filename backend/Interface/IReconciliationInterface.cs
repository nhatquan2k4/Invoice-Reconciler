using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using InvoiceReconciler.Models;
using InvoiceReconciler.Models.Reconciliation;

namespace InvoiceReconciler.Interface
{
    public interface IReconciliationInterface
    {
        Task<ReconciliationState> ParseInvoiceAsync(ReconciliationState state); 
        Task<ReconciliationState> ExtractCompanyNameAsync(ReconciliationState state);
        Task<ReconciliationState> FindContractAsync(ReconciliationState state);
        Task<ReconciliationState> RetrieveContractAsync(ReconciliationState state);
        Task<ReconciliationState> ReconcileAsync(ReconciliationState state);
        Task<string> CallOpenAIAsync(string model, string systemMessage, string userMessage);
        ReconciliationResult CreateErrorResult(ReconciliationState state);
    }
}