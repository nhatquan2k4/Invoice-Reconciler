using Microsoft.AspNetCore.Mvc;
using InvoiceReconciler.Models;
using InvoiceReconciler.Services;
using InvoiceReconciler.Interface;
using InvoiceReconciler.Models.Invoices;

namespace InvoiceReconciler.Controllers;

// Invoice API controller
// Handles invoice upload, status checking, and reconciliation
[ApiController]
[Route("api/invoices")]
[Produces("application/json")]
public class InvoicesController : ControllerBase
{
    private readonly ILlamaIndexInterface _llamaIndexService;
    private readonly IReconciliationWorkflowInterface _reconciliationService;
    private readonly ILogger<InvoicesController> _logger;

    public InvoicesController(
        ILlamaIndexInterface llamaIndexService,
        IReconciliationWorkflowInterface reconciliationService,
        ILogger<InvoicesController> logger)
    {
        _llamaIndexService = llamaIndexService;
        _reconciliationService = reconciliationService;
        _logger = logger;
    }


    // Upload invoice files for parsing
    [HttpPost("upload")]
    [ProducesResponseType(typeof(UploadInvoiceResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<UploadInvoiceResponse>> UploadInvoices(
        [FromForm] List<IFormFile> files,
        [FromHeader(Name = "X-API-Key")] string apiKey,
        [FromHeader(Name = "X-Project-ID")] string projectId,
        [FromHeader(Name = "X-Organization-ID")] string organizationId)
    {
        try
        {
            if (string.IsNullOrEmpty(apiKey) || string.IsNullOrEmpty(projectId) || string.IsNullOrEmpty(organizationId))
            {
                return BadRequest("Missing required headers");
            }

            var uploadedFiles = new List<UploadInvoiceFile>();

            foreach (var file in files)
            {
                using var memoryStream = new MemoryStream();
                await file.CopyToAsync(memoryStream);
                var fileContent = memoryStream.ToArray();

                var jobId = await _llamaIndexService.UploadFileForParsingAsync(
                    apiKey,
                    organizationId,
                    projectId,
                    fileContent,
                    file.FileName
                );

                uploadedFiles.Add(new UploadInvoiceFile
                {
                    FileName = file.FileName,
                    JobId = jobId
                });
            }

            return Ok(new UploadInvoiceResponse
            {
                Message = $"Successfully uploaded {uploadedFiles.Count} invoice(s)",
                Files = uploadedFiles
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Invoice upload failed");
            return StatusCode(500, $"Upload failed: {ex.Message}");
        }
    }

    // Check the processing status of an uploaded invoice
    [HttpGet("status")]
    [ProducesResponseType(typeof(InvoiceStatusResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<InvoiceStatusResponse>> GetInvoiceStatus(
        [FromQuery] string jobId,
        [FromHeader(Name = "X-API-Key")] string apiKey,
        [FromHeader(Name = "X-Organization-ID")] string organizationId)
    {
        try
        {
            if (string.IsNullOrEmpty(apiKey) || string.IsNullOrEmpty(organizationId))
            {
                return BadRequest("Missing required headers");
            }

            // Try to get the parsing result
            // If successful, the job is completed
            await _llamaIndexService.GetParsingResultAsync(apiKey, organizationId, jobId);

            return Ok(new InvoiceStatusResponse
            {
                JobId = jobId,
                Status = "completed",
                Message = "Invoice parsing completed successfully"
            });
        }
        catch (Exception ex)
        {
            // If we get an error, the job might still be processing
            var errorMsg = ex.Message.ToLower();
            if (errorMsg.Contains("not found") || errorMsg.Contains("404"))
            {
                return Ok(new InvoiceStatusResponse
                {
                    JobId = jobId,
                    Status = "processing",
                    Message = "Invoice is still being processed"
                });
            }
            else
            {
                return Ok(new InvoiceStatusResponse
                {
                    JobId = jobId,
                    Status = "error",
                    Message = $"Error checking status: {ex.Message}"
                });
            }
        }
    }


    // Reconcile an invoice against contracts
    [HttpPost("reconcile")]
    [ProducesResponseType(typeof(ReconcileInvoiceResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ReconcileInvoiceResponse>> ReconcileInvoice(
        [FromQuery] string jobId,
        [FromHeader(Name = "X-API-Key")] string apiKey,
        [FromHeader(Name = "X-Project-ID")] string projectId,
        [FromHeader(Name = "X-Organization-ID")] string organizationId,
        [FromHeader(Name = "X-Index-ID")] string indexId)
    {
        try
        {
            if (string.IsNullOrEmpty(apiKey) || string.IsNullOrEmpty(projectId) ||
                string.IsNullOrEmpty(organizationId) || string.IsNullOrEmpty(indexId))
            {
                return BadRequest("Missing required headers");
            }

            var result = await _reconciliationService.RunReconciliationAsync(
                jobId,
                apiKey,
                projectId,
                organizationId,
                indexId
            );

            if (result.Error != null)
            {
                return StatusCode(500, $"Reconciliation failed: {result.Error}");
            }

            return Ok(new ReconcileInvoiceResponse
            {
                JobId = result.JobId,
                CompanyName = result.CompanyName,
                ContractId = result.ContractId,
                ContractName = result.ContractName,
                InvoiceMarkdown = result.InvoiceMarkdown,
                Discrepancies = result.Discrepancies,
                ReconciliationSummary = result.ReconciliationSummary,
                HasIssues = result.HasIssues
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Reconciliation failed");
            return StatusCode(500, $"Reconciliation failed: {ex.Message}");
        }
    }
}
