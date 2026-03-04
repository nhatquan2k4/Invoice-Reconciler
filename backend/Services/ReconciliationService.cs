using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using InvoiceReconciler.Interface;
using InvoiceReconciler.Models;
using InvoiceReconciler.Models.Reconciliation;

namespace InvoiceReconciler.Services
{
    public class ReconciliationService : IReconciliationInterface
    {
        private readonly ILlamaIndexInterface _llamaIndexService;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration; 
        private readonly ILogger<ReconciliationService> _logger;
        private readonly string _openAiApiKey;
        private readonly string _openAiModel;
        private readonly string _openAiReconcileModel;

        public ReconciliationService(ILlamaIndexInterface llamaIndexService, IHttpClientFactory httpClientFactory, IConfiguration configuration, ILogger<ReconciliationService> logger)
        {
            _llamaIndexService = llamaIndexService;
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
            _logger = logger;
            _openAiApiKey = _configuration["OpenAI:ApiKey"] ?? throw new InvalidOperationException("OpenAI API Key not configured");
            _openAiModel = _configuration["OpenAI:Model"] ?? "gpt-4o";
            _openAiReconcileModel = _configuration["OpenAI:ReconcileModel"] ?? "o3-mini";
        }

        public async Task<string> CallOpenAIAsync(string model, string systemMessage, string userMessage)
        {
            using var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _openAiApiKey);

            var payload = new
            {
                model,
                messages = new[]
                {
                    new { role = "system", content = systemMessage },
                    new { role = "user", content = userMessage }
                }
            };

            var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
            var response = await client.PostAsync("https://api.openai.com/v1/chat/completions", content);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync();
            var result = JsonSerializer.Deserialize<JsonElement>(json);

            return result.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? "";
        }

        public async Task<ReconciliationState> ParseInvoiceAsync(ReconciliationState state)
        {
            try
            {
                _logger.LogInformation("[Workflow] Step 1: Parsing invoice for job {JobId}", state.JobId);

                var markdown = await _llamaIndexService.GetParsingResultAsync(
                    state.ApiKey,
                    state.OrganizationId,
                    state.JobId
                );

                state.InvoiceMarkdown = markdown;
                _logger.LogInformation("[Workflow] Step 1 completed: Invoice parsed successfully");
                return state;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[Workflow] Error in parse_invoice");
                state.Error = $"Failed to parse invoice: {ex.Message}";
                return state;
            }
        }

        public async Task<ReconciliationState> ExtractCompanyNameAsync(ReconciliationState state)
        {
            if (state.Error != null) return state;

            try
            {
                _logger.LogInformation("[Workflow] Step 2: Extracting company name from invoice");

                var prompt = $@"Extract the company name from the following invoice markdown.

    Return ONLY the name of the company as a string, with no other text.
    Don't use markdown formatting.

    Invoice:
    {state.InvoiceMarkdown}";

                var companyName = await CallOpenAIAsync(_openAiModel, "You are an expert at extracting company names from invoices.", prompt);
                
                state.CompanyName = companyName.Trim();
                _logger.LogInformation("[Workflow] Step 2 completed: Company name extracted: {CompanyName}", state.CompanyName);
                return state;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[Workflow] Error in extract_company");
                state.Error = $"Failed to extract company name: {ex.Message}";
                return state;
            }
        }

        public async Task<ReconciliationState> FindContractAsync(ReconciliationState state)
        {
            if (state.Error != null) return state;

            try
            {
                _logger.LogInformation("[Workflow] Step 3: Finding contract for company: {CompanyName}", state.CompanyName);

                var nodes = await _llamaIndexService.SearchContractsAsync(
                    state.ApiKey,
                    state.ProjectId,
                    state.IndexId,
                    state.CompanyName
                );

                if (nodes == null || nodes.Count == 0)
                {
                    state.Error = "No matching contract found";
                    return state;
                }

                // Get the best matching document
                var firstNode = nodes[0];
                var metadata = new Dictionary<string, object>();
                
                if (firstNode.TryGetValue("node", out var nodeObj))
                {
                    var nodeJson = JsonSerializer.Serialize(nodeObj);
                    var nodeElement = JsonSerializer.Deserialize<JsonElement>(nodeJson);
                    
                    if (nodeElement.TryGetProperty("metadata", out var metadataElement))
                    {
                        metadata = JsonSerializer.Deserialize<Dictionary<string, object>>(metadataElement.GetRawText()) 
                            ?? new Dictionary<string, object>();
                    }
                }

                if (!metadata.TryGetValue("document_id", out var documentId))
                {
                    state.Error = "Document ID not found in search results";
                    return state;
                }

                state.ContractId = documentId?.ToString() ?? "";
                state.ContractName = metadata.TryGetValue("file_name", out var fileName) 
                    ? fileName?.ToString() ?? "Unknown" 
                    : "Unknown";

                _logger.LogInformation("[Workflow] Step 3 completed: Found contract {ContractId}", state.ContractId);
                return state;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[Workflow] Error in find_contract");
                state.Error = $"Failed to find contract: {ex.Message}";
                return state;
            }
        }

        public async Task<ReconciliationState> RetrieveContractAsync(ReconciliationState state)
        {
            if (state.Error != null) return state;

            try
            {
                _logger.LogInformation("[Workflow] Step 4: Retrieving full contract text for {ContractId}", state.ContractId);

                var contractText = await _llamaIndexService.RetrieveDocumentAsync(
                    state.ApiKey,
                    state.ContractId
                );

                state.ContractText = contractText;
                _logger.LogInformation("[Workflow] Step 4 completed: Contract text retrieved");
                return state;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[Workflow] Error in retrieve_contract");
                state.Error = $"Failed to retrieve contract: {ex.Message}";
                return state;
            }
        }

        public async Task<ReconciliationState> ReconcileAsync(ReconciliationState state)
        {
            if (state.Error != null) return state;

            try
            {
                _logger.LogInformation("[Workflow] Step 5: Reconciling invoice against contract");

                var prompt = $@"Your job is to reconcile an invoice against a contract.

    You will be given:
    1. The full text of a contract
    2. The full text of an invoice

    Your task:
    - Compare the invoice details against the contract terms
    - Identify any discrepancies, including but not limited to:
    * Pricing differences
    * Quantity mismatches
    * Service/product differences
    * Date/timeline issues
    * Payment term violations
    * Any other relevant discrepancies

    Return your response as a JSON object with the following structure:
    {{
    ""has_issues"": true/false,
    ""summary"": ""Brief summary of findings"",
    ""discrepancies"": [
        {{
        ""type"": ""pricing|quantity|service|date|terms|other"",
        ""description"": ""Detailed description of the discrepancy"",
        ""contract_value"": ""What the contract specifies"",
        ""invoice_value"": ""What the invoice shows"",
        ""severity"": ""low|medium|high""
        }}
    ]
    }}

    If no discrepancies are found, return has_issues as false and an empty discrepancies array.

    CONTRACT:
    {state.ContractText}

    INVOICE:
    {state.InvoiceMarkdown}

    Return ONLY the JSON object, no other text.";

                var response = await CallOpenAIAsync(
                    _openAiReconcileModel,
                    "You are an expert financial analyst specializing in contract reconciliation.",
                    prompt
                );

                try
                {
                    var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                    var result = JsonSerializer.Deserialize<JsonElement>(response.Trim());

                    state.HasIssues = result.GetProperty("has_issues").GetBoolean();
                    state.ReconciliationSummary = result.GetProperty("summary").GetString() ?? "";
                    
                    if (result.TryGetProperty("discrepancies", out var discrepancies))
                    {
                        state.Discrepancies = JsonSerializer.Deserialize<List<Dictionary<string, object>>>(
                            discrepancies.GetRawText()) ?? new List<Dictionary<string, object>>();
                    }
                }
                catch (JsonException)
                {
                    // Fallback if JSON parsing fails
                    state.HasIssues = true;
                    state.ReconciliationSummary = "Error parsing reconciliation results";
                    state.Discrepancies = new List<Dictionary<string, object>>
                    {
                        new()
                        {
                            ["type"] = "error",
                            ["description"] = "Failed to parse LLM response",
                            ["contract_value"] = "",
                            ["invoice_value"] = response,
                            ["severity"] = "high"
                        }
                    };
                }

                _logger.LogInformation("[Workflow] Step 5 completed: Reconciliation finished. Issues found: {HasIssues}", state.HasIssues);
                return state;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[Workflow] Error in reconcile");
                state.Error = $"Failed to reconcile: {ex.Message}";
                return state;
            }
        }

        public ReconciliationResult CreateErrorResult(ReconciliationState state)
        {
            return new ReconciliationResult
            {
                JobId = state.JobId,
                Error = state.Error
            };
        }
    }
}