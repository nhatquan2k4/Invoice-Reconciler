import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:8000";

export async function GET(request: NextRequest) {
  try {
    const apiKey = request.headers.get("X-API-Key");
    const indexId = request.headers.get("X-Index-ID");
    const projectId = request.headers.get("X-Project-ID");
    const organizationId = request.headers.get("X-Organization-ID");

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("job_id");

    if (!apiKey) {
      return NextResponse.json({ error: "API key is required" }, { status: 401 });
    }
    if (!jobId) {
      return NextResponse.json({ error: "job_id is required" }, { status: 400 });
    }
    if (!organizationId) {
      return NextResponse.json({ error: "Organization ID is required" }, { status: 400 });
    }
    if (!indexId) {
      return NextResponse.json({ error: "Index ID is required" }, { status: 400 });
    }
    if (!projectId) {
      return NextResponse.json({ error: "Project ID is required" }, { status: 400 });
    }

    // Proxy sang C# backend: POST /api/invoices/reconcile?jobId={jobId}
    const backendUrl = new URL(`${BACKEND_URL}/api/invoices/reconcile`);
    backendUrl.searchParams.set("jobId", jobId);

    const response = await fetch(backendUrl.toString(), {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "X-Index-ID": indexId,
        "X-Project-ID": projectId,
        "X-Organization-ID": organizationId,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Backend reconcile error:", errorText);
      return NextResponse.json(
        { error: "Failed to start reconciliation process" },
        { status: response.status },
      );
    }

    const data = await response.json();

    // Backend C# trả:
    // { jobId, companyName, contractId, contractName, invoiceMarkdown,
    //   discrepancies: [{field, invoiceValue, contractValue, description}],
    //   reconciliationSummary, hasIssues }
    //
    // FE (InvoiceUpload.tsx) cần:
    // { contractId, markdown, status, errors?, total_due?, due_date?, friendlyName }
    // và gọi: addReconciledInvoice(data.contractId, data)

    const errors = data.discrepancies
      ? data.discrepancies.map(
        (d: { description?: string; field?: string; invoiceValue?: string; contractValue?: string }) =>
          d.description ||
          `${d.field}: invoice=${d.invoiceValue}, contract=${d.contractValue}`,
      )
      : [];

    return NextResponse.json({
      // Fields FE cần trực tiếp
      contractId: data.contractId,
      markdown: data.invoiceMarkdown,
      friendlyName: data.contractName || data.companyName,
      // Reconciliation outcome
      status: data.hasIssues ? "failure" : "success",
      errors: errors.length > 0 ? errors : undefined,
      // Summary thêm vào context
      reconciliationSummary: data.reconciliationSummary,
      companyName: data.companyName,
      contractName: data.contractName,
      hasIssues: data.hasIssues,
      discrepancies: data.discrepancies,
    });
  } catch (error) {
    console.error("Error in reconciliation process:", error);
    return NextResponse.json(
      { error: "Failed to start reconciliation process" },
      { status: 500 },
    );
  }
}
