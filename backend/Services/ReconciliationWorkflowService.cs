using System.Text;
using System.Text.Json;
using System.Net.Http.Headers;
using InvoiceReconciler.Interface;
using InvoiceReconciler.Models;
using InvoiceReconciler.Models.Reconciliation;

namespace InvoiceReconciler.Services;

/// Workflow service for invoice reconciliation
/// Orchestrates the process of matching invoices to contracts and identifying discrepancies
public class ReconciliationWorkflowService : IReconciliationWorkflowInterface
{
    private readonly IReconciliationInterface _reconciliationService;
    private readonly ILogger<ReconciliationWorkflowService> _logger;

    public ReconciliationWorkflowService(
        IReconciliationInterface reconciliationService,
        ILogger<ReconciliationWorkflowService> logger)
    {
        _reconciliationService = reconciliationService;
        _logger = logger;
    }

    /// Run the complete reconciliation workflow
    public async Task<ReconciliationResult> RunReconciliationAsync(
        string jobId,
        string apiKey,
        string projectId,
        string organizationId,
        string indexId)
    {
        _logger.LogInformation("[Workflow] Starting reconciliation workflow for job {JobId}", jobId);

        var state = new ReconciliationState
        {
            JobId = jobId,
            ApiKey = apiKey,
            ProjectId = projectId,
            OrganizationId = organizationId,
            IndexId = indexId
        };

        // Step 1: Parse invoice
        state = await _reconciliationService.ParseInvoiceAsync(state);
        if (state.Error != null)
        {
            return _reconciliationService.CreateErrorResult(state);
        }

        // Step 2: Extract company name
        state = await _reconciliationService. ExtractCompanyNameAsync(state);
        if (state.Error != null)
        {
            return _reconciliationService.CreateErrorResult(state);
        }

        // Step 3: Find matching contract
        state = await _reconciliationService.FindContractAsync(state);
        if (state.Error != null)
        {
            return _reconciliationService.CreateErrorResult(state);
        }

        // Step 4: Retrieve full contract text
        state = await _reconciliationService.RetrieveContractAsync(state);
        if (state.Error != null)
        {
            return _reconciliationService.CreateErrorResult(state);
        }

        // Step 5: Reconcile invoice against contract
        state = await _reconciliationService.ReconcileAsync(state);
        if (state.Error != null)
        {
            return _reconciliationService.CreateErrorResult(state);
        }

        _logger.LogInformation("[Workflow] Reconciliation workflow completed");

        return new ReconciliationResult
        {
            JobId = state.JobId,
            CompanyName = state.CompanyName,
            ContractId = state.ContractId,
            ContractName = state.ContractName,
            InvoiceMarkdown = state.InvoiceMarkdown,
            Discrepancies = state.Discrepancies,
            ReconciliationSummary = state.ReconciliationSummary,
            HasIssues = state.HasIssues
        };
    }
}
