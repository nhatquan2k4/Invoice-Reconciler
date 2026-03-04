using System.Text;
using System.Text.Json;
using System.Net.Http.Headers;
using InvoiceReconciler.Interface;

namespace InvoiceReconciler.Services;

/// Service for interacting with LlamaIndex Cloud API
/// Handles authentication, file uploads, pipeline management, and retrieval
public class LlamaIndexService : ILlamaIndexInterface
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly string _baseUrl;

    public LlamaIndexService(IHttpClientFactory httpClientFactory, IConfiguration configuration)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _baseUrl = _configuration["LlamaIndex:ApiBaseUrl"] ?? "https://api.cloud.llamaindex.ai/api/v1";
    }

    private HttpClient CreateClient(string apiKey)
    {
        var client = _httpClientFactory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        client.Timeout = TimeSpan.FromSeconds(60);
        return client;
    }

    /// Validate LlamaIndex API key and get project info
    public async Task<Dictionary<string, string>> ValidateApiKeyAsync(string apiKey)
    {
        using var client = CreateClient(apiKey);
        
        var response = await client.GetAsync($"{_baseUrl}/projects/current");
        response.EnsureSuccessStatusCode();
        
        var json = await response.Content.ReadAsStringAsync();
        var data = JsonSerializer.Deserialize<JsonElement>(json);
        
        return new Dictionary<string, string>
        {
            ["project_id"] = data.GetProperty("id").GetString() ?? "",
            ["organization_id"] = data.GetProperty("organization_id").GetString() ?? ""
        };
    }


    /// Get existing pipeline or create a new one
    public async Task<string> GetOrCreatePipelineAsync(string apiKey, string projectId, string organizationId, string pipelineName = "Invoicer Index")
    {
        using var client = CreateClient(apiKey);
        
        // Check if pipeline exists
        var listUrl = $"{_baseUrl}/pipelines?project_id={projectId}&organization_id={organizationId}&pipeline_name={Uri.EscapeDataString(pipelineName)}";
        var listResponse = await client.GetAsync(listUrl);
        
        if (listResponse.IsSuccessStatusCode)
        {
            var json = await listResponse.Content.ReadAsStringAsync();
            var data = JsonSerializer.Deserialize<JsonElement>(json);
            
            if (data.ValueKind == JsonValueKind.Array && data.GetArrayLength() > 0)
            {
                return data[0].GetProperty("id").GetString() ?? "";
            }
        }
        
        // Create new pipeline
        var createUrl = $"{_baseUrl}/pipelines?project_id={projectId}&organization_id={organizationId}";
        var payload = new
        {
            name = pipelineName,
            transform_config = new { mode = "auto" },
            data_sink_id = (string?)null
        };
        
        var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
        var createResponse = await client.PostAsync(createUrl, content);
        createResponse.EnsureSuccessStatusCode();
        
        var createJson = await createResponse.Content.ReadAsStringAsync();
        var createData = JsonSerializer.Deserialize<JsonElement>(createJson);
        
        return createData.GetProperty("id").GetString() ?? "";
    }

    /// Upload a file to LlamaIndex Cloud storage
    public async Task<string> UploadFileAsync(string apiKey, string projectId, string organizationId, byte[] fileContent, string fileName)
    {
        using var client = CreateClient(apiKey);
        
        using var formData = new MultipartFormDataContent();
        formData.Add(new ByteArrayContent(fileContent), "upload_file", fileName);
        
        var url = $"{_baseUrl}/files?project_id={projectId}&organization_id={organizationId}&external_file_id={Uri.EscapeDataString(fileName)}";
        
        var response = await client.PostAsync(url, formData);
        response.EnsureSuccessStatusCode();
        
        var json = await response.Content.ReadAsStringAsync();
        var data = JsonSerializer.Deserialize<JsonElement>(json);
        
        return data.GetProperty("id").GetString() ?? "";
    }


    /// Associate uploaded files with a pipeline for indexing
    public async Task<Dictionary<string, object>> AssociateFilesWithPipelineAsync(string apiKey, string pipelineId, List<string> fileIds)
    {
        using var client = CreateClient(apiKey);
        
        // API expects array of objects with file_id property
        var payload = fileIds.Select(id => new { file_id = id }).ToList();
        var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
        
        var url = $"{_baseUrl}/pipelines/{pipelineId}/files";
        var response = await client.PutAsync(url, content);
        
        if (!response.IsSuccessStatusCode)
        {
            var errorContent = await response.Content.ReadAsStringAsync();
            throw new HttpRequestException($"Associate files failed with status {response.StatusCode}: {errorContent}");
        }
        
        var json = await response.Content.ReadAsStringAsync();
        
        // Return a simple success response since API response format may vary
        return new Dictionary<string, object>
        {
            ["success"] = true,
            ["file_count"] = fileIds.Count
        };
    }

    /// List all documents in a pipeline
    public async Task<List<Dictionary<string, object>>> ListPipelineDocumentsAsync(string apiKey, string pipelineId)
    {
        using var client = CreateClient(apiKey);
        
        var url = $"{_baseUrl}/pipelines/{pipelineId}/documents";
        var response = await client.GetAsync(url);
        response.EnsureSuccessStatusCode();
        
        var json = await response.Content.ReadAsStringAsync();
        return JsonSerializer.Deserialize<List<Dictionary<string, object>>>(json) ?? new List<Dictionary<string, object>>();
    }


    /// Upload a file to LlamaParse for parsing
    public async Task<string> UploadFileForParsingAsync(string apiKey, string organizationId, string projectId, byte[] fileContent, string fileName)
    {
        using var client = CreateClient(apiKey);
        
        using var formData = new MultipartFormDataContent();
        formData.Add(new ByteArrayContent(fileContent), "file", fileName);
        formData.Add(new StringContent("markdown"), "result_type");
        
        var url = $"{_baseUrl}/parsing/upload?organization_id={organizationId}&project_id={projectId}";
        
        var response = await client.PostAsync(url, formData);
        response.EnsureSuccessStatusCode();
        
        var json = await response.Content.ReadAsStringAsync();
        var data = JsonSerializer.Deserialize<JsonElement>(json);
        
        return data.GetProperty("id").GetString() ?? "";
    }


    /// Get the parsing result for a job
    public async Task<string> GetParsingResultAsync(string apiKey, string organizationId, string jobId)
    {
        using var client = CreateClient(apiKey);
        
        var url = $"{_baseUrl}/parsing/job/{jobId}/result/markdown?organization_id={organizationId}";
        var response = await client.GetAsync(url);
        response.EnsureSuccessStatusCode();
        
        var json = await response.Content.ReadAsStringAsync();
        var data = JsonSerializer.Deserialize<JsonElement>(json);
        
        return data.GetProperty("markdown").GetString() ?? "";
    }


    /// Search for contracts using vector search
    public async Task<List<Dictionary<string, object>>> SearchContractsAsync(string apiKey, string projectId, string pipelineId, string query, int topK = 5)
    {
        using var client = CreateClient(apiKey);
        
        var payload = new
        {
            query,
            search_filters = new { },
            top_k = topK
        };
        
        var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
        
        var url = $"{_baseUrl}/projects/{projectId}/indices/{pipelineId}/search";
        var response = await client.PostAsync(url, content);
        response.EnsureSuccessStatusCode();
        
        var json = await response.Content.ReadAsStringAsync();
        var data = JsonSerializer.Deserialize<JsonElement>(json);
        
        var results = new List<Dictionary<string, object>>();
        if (data.TryGetProperty("retrieval_nodes", out var nodes))
        {
            foreach (var node in nodes.EnumerateArray())
            {
                var dict = JsonSerializer.Deserialize<Dictionary<string, object>>(node.GetRawText()) ?? new Dictionary<string, object>();
                results.Add(dict);
            }
        }
        
        return results;
    }

    /// Retrieve full document content
    public async Task<string> RetrieveDocumentAsync(string apiKey, string documentId)
    {
        using var client = CreateClient(apiKey);
        
        var url = $"{_baseUrl}/documents/{documentId}";
        var response = await client.GetAsync(url);
        response.EnsureSuccessStatusCode();
        
        var json = await response.Content.ReadAsStringAsync();
        var data = JsonSerializer.Deserialize<JsonElement>(json);
        
        if (data.TryGetProperty("text", out var text))
        {
            return text.GetString() ?? "";
        }
        
        return "";
    }
}
