using Microsoft.AspNetCore.Mvc;
using InvoiceReconciler.Models;
using InvoiceReconciler.Services;
using InvoiceReconciler.Interface;

namespace InvoiceReconciler.Controllers;

// Initialize API controller
// Handles pipeline initialization
[ApiController]
[Route("api/initialize")]
[Produces("application/json")]
public class InitializeController : ControllerBase
{
    private readonly ILlamaIndexInterface _llamaIndexService;
    private readonly ILogger<InitializeController> _logger;

    public InitializeController(ILlamaIndexInterface llamaIndexService, ILogger<InitializeController> logger)
    {
        _llamaIndexService = llamaIndexService;
        _logger = logger;
    }

    // Initialize or get existing pipeline
    [HttpPost("get-indexId")]
    [ProducesResponseType(typeof(InitializeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<InitializeResponse>> Initialize(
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

            var indexId = await _llamaIndexService.GetOrCreatePipelineAsync(
                apiKey,
                projectId,
                organizationId,
                "Invoicer Index"
            );

            return Ok(new InitializeResponse
            {
                Message = "Pipeline initialized successfully",
                IndexId = indexId
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Pipeline initialization failed");
            return StatusCode(500, $"Initialization failed: {ex.Message}");
        }
    }
}
