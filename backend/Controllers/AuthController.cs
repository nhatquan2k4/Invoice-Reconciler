using Microsoft.AspNetCore.Mvc;
using InvoiceReconciler.Models;
using InvoiceReconciler.Interface;
using InvoiceReconciler.Models.Auth;

namespace InvoiceReconciler.Controllers;

// Authentication API controller
// Handles API key validation for LlamaIndex Cloud
[ApiController]
[Route("api/auth")]
[Produces("application/json")]
public class AuthController : ControllerBase
{
    private readonly ILlamaIndexInterface _llamaIndexService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(ILlamaIndexInterface llamaIndexService, ILogger<AuthController> logger)
    {
        _llamaIndexService = llamaIndexService;
        _logger = logger;
    }

    // Validate LlamaIndex Cloud API key
    [HttpPost("validate")]
    [ProducesResponseType(typeof(ValidateApiKeyResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<ValidateApiKeyResponse>> ValidateApiKey([FromBody] ValidateApiKeyRequestModels request)
    {
        try
        {
            var result = await _llamaIndexService.ValidateApiKeyAsync(request.ApiKey);

            return Ok(new ValidateApiKeyResponse
            {
                Valid = true,
                ProjectId = result["project_id"],
                OrganizationId = result["organization_id"]
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "API key validation failed");
            return Ok(new ValidateApiKeyResponse
            {
                Valid = false,
                Message = $"Invalid API key: {ex.Message}"
            });
        }
    }
}
