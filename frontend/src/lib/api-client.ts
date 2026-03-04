const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

interface ApiHeaders {
  apiKey: string;
  indexId?: string;
  projectId?: string;
  organizationId?: string;
}

function getHeaders(customHeaders: ApiHeaders): HeadersInit {
  const headers: HeadersInit = {
    "X-API-Key": customHeaders.apiKey,
  };

  if (customHeaders.indexId) {
    headers["X-Index-ID"] = customHeaders.indexId;
  }
  if (customHeaders.projectId) {
    headers["X-Project-ID"] = customHeaders.projectId;
  }
  if (customHeaders.organizationId) {
    headers["X-Organization-ID"] = customHeaders.organizationId;
  }

  return headers;
}

// Authentication
export async function validateApiKey(apiKey: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/validate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ api_key: apiKey }),
  });

  if (!response.ok) {
    throw new Error("Failed to validate API key");
  }

  return response.json();
}

// Initialize
export async function initializePipeline(headers: ApiHeaders) {
  const response = await fetch(`${API_BASE_URL}/api/initialize`, {
    method: "POST",
    headers: getHeaders(headers),
  });

  if (!response.ok) {
    throw new Error("Failed to initialize pipeline");
  }

  return response.json();
}

// Contracts
export async function uploadContracts(files: File[], headers: ApiHeaders) {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append("files", file);
  });

  const response = await fetch(`${API_BASE_URL}/api/contracts/upload`, {
    method: "POST",
    headers: getHeaders(headers),
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Failed to upload contracts");
  }

  return response.json();
}

export async function listContracts(headers: ApiHeaders) {
  const response = await fetch(`${API_BASE_URL}/api/contracts/list`, {
    method: "GET",
    headers: getHeaders(headers),
  });

  if (!response.ok) {
    throw new Error("Failed to list contracts");
  }

  return response.json();
}

export async function setContractName(
  documentId: string,
  name: string,
  headers: ApiHeaders,
) {
  const response = await fetch(`${API_BASE_URL}/api/contracts/setname`, {
    method: "POST",
    headers: {
      ...getHeaders(headers),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ document_id: documentId, name }),
  });

  if (!response.ok) {
    throw new Error("Failed to set contract name");
  }

  return response.json();
}

// Invoices
export async function uploadInvoices(files: File[], headers: ApiHeaders) {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append("files", file);
  });

  const response = await fetch(`${API_BASE_URL}/api/invoices/upload`, {
    method: "POST",
    headers: getHeaders(headers),
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Failed to upload invoices");
  }

  return response.json();
}

export async function getInvoiceStatus(jobId: string, headers: ApiHeaders) {
  const response = await fetch(
    `${API_BASE_URL}/api/invoices/status?job_id=${jobId}`,
    {
      method: "GET",
      headers: getHeaders(headers),
    },
  );

  if (!response.ok) {
    throw new Error("Failed to get invoice status");
  }

  return response.json();
}

export async function reconcileInvoice(jobId: string, headers: ApiHeaders) {
  const response = await fetch(
    `${API_BASE_URL}/api/invoices/reconcile?job_id=${jobId}`,
    {
      method: "GET",
      headers: getHeaders(headers),
    },
  );

  if (!response.ok) {
    throw new Error("Failed to reconcile invoice");
  }

  return response.json();
}
