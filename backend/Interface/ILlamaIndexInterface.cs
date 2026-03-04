using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Interface
{
    public interface ILlamaIndexInterface
    {
        Task<Dictionary<string, string>> ValidateApiKeyAsync(string apiKey);
        Task<string> GetOrCreatePipelineAsync(string apiKey, string projectId, string organizationId, string pipelineName = "Invoicer Index");
        Task<string> UploadFileAsync(string apiKey, string projectId, string organizationId, byte[] fileContent, string fileName);
        Task<Dictionary<string, object>> AssociateFilesWithPipelineAsync(string apiKey, string pipelineId, List<string> fileIds);
        Task<List<Dictionary<string, object>>> ListPipelineDocumentsAsync(string apiKey, string pipelineId);
        Task<string> UploadFileForParsingAsync(string apiKey, string organizationId, string projectId, byte[] fileContent, string fileName);
        Task<string> GetParsingResultAsync(string apiKey, string organizationId, string jobId);
        Task<List<Dictionary<string, object>>> SearchContractsAsync(string apiKey, string projectId, string pipelineId, string query, int topK = 5);
        Task<string> RetrieveDocumentAsync(string apiKey, string documentId);
    }
}