using Microsoft.AspNetCore.Mvc;
using InvoiceReconciler.Models;
using InvoiceReconciler.Services;
using InvoiceReconciler.Interface;
using InvoiceReconciler.Models.Contract;

namespace InvoiceReconciler.Controllers;

// Contract API controller
// Handles contract upload, listing, and management
[ApiController]
[Route("api/contracts")]
[Produces("application/json")]
public class ContractsController : ControllerBase
{
    private readonly ILlamaIndexInterface _llamaIndexService;
    private readonly ILogger<ContractsController> _logger;

    public ContractsController(ILlamaIndexInterface llamaIndexService, ILogger<ContractsController> logger)
    {
        _llamaIndexService = llamaIndexService;
        _logger = logger;
    }

    // Upload contract files to LlamaIndex Cloud
    [HttpPost("upload")]
    [ProducesResponseType(typeof(UploadContractResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<UploadContractResponse>> UploadContracts(
        [FromForm] List<IFormFile> files,
        [FromHeader(Name = "X-API-Key")] string apiKey,
        [FromHeader(Name = "X-Index-ID")] string indexId,
        [FromHeader(Name = "X-Project-ID")] string projectId,
        [FromHeader(Name = "X-Organization-ID")] string organizationId)
    {
        try
        {
            if (string.IsNullOrEmpty(apiKey) || string.IsNullOrEmpty(indexId) ||
                string.IsNullOrEmpty(projectId) || string.IsNullOrEmpty(organizationId))
            {
                return BadRequest("Missing required headers");
            }

            var fileIds = new List<string>();

            foreach (var file in files)
            {
                using var memoryStream = new MemoryStream();
                await file.CopyToAsync(memoryStream);
                var fileContent = memoryStream.ToArray();

                var fileId = await _llamaIndexService.UploadFileAsync(
                    apiKey,
                    projectId,
                    organizationId,
                    fileContent,
                    file.FileName
                );

                fileIds.Add(fileId);
            }

            // Associate files with pipeline
            await _llamaIndexService.AssociateFilesWithPipelineAsync(
                apiKey,
                indexId,
                fileIds
            );

            return Ok(new UploadContractResponse
            {
                Message = $"Successfully uploaded {fileIds.Count} contract(s)",
                FileIds = fileIds
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Contract upload failed");
            return StatusCode(500, $"Upload failed: {ex.Message}");
        }
    }

    // List all contracts in the pipeline
    [HttpGet("list")]
    [ProducesResponseType(typeof(ListContractsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<ListContractsResponse>> ListContracts(
        [FromHeader(Name = "X-API-Key")] string apiKey,
        [FromHeader(Name = "X-Index-ID")] string indexId)
    {
        try
        {
            if (string.IsNullOrEmpty(apiKey) || string.IsNullOrEmpty(indexId))
            {
                return BadRequest("Missing required headers");
            }

            var documents = await _llamaIndexService.ListPipelineDocumentsAsync(apiKey, indexId);

            var contracts = documents.Select(doc =>
            {
                var metadata = doc.TryGetValue("metadata", out var metaObj)
                    ? System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, object>>(
                        System.Text.Json.JsonSerializer.Serialize(metaObj)) ?? new Dictionary<string, object>()
                    : new Dictionary<string, object>();

                return new ContractListItem
                {
                    Id = doc.TryGetValue("id", out var id) ? id?.ToString() ?? "" : "",
                    Name = metadata.TryGetValue("file_name", out var fileName) ? fileName?.ToString() ?? "Unknown" : "Unknown",
                    Metadata = metadata
                };
            }).ToList();

            return Ok(new ListContractsResponse
            {
                Contracts = contracts,
                Total = contracts.Count
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to list contracts");
            return StatusCode(500, $"Failed to list contracts: {ex.Message}");
        }
    }


    // Set a custom name for a contract
    [HttpPost("setname")]
    [ProducesResponseType(typeof(SetContractNameResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<SetContractNameResponse>> SetContractName([FromBody] SetContractNameRequest request)
    {
        try
        {
            // This would require additional API implementation
            // For now, return not implemented
            return Ok(new SetContractNameResponse
            {
                Success = false,
                Message = "Feature not yet implemented"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to set contract name");
            return Ok(new SetContractNameResponse
            {
                Success = false,
                Message = ex.Message
            });
        }
    }
}
