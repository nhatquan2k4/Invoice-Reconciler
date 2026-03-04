using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace InvoiceReconciler.Models.Auth
{
    // Request model for API key validatio
    public class ValidateApiKeyRequestModels
    {
        public required string ApiKey { get; set; }
    }
}