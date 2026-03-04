import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:8000";

export async function GET(req: NextRequest) {
  try {
    const apiKey = req.headers.get("X-API-Key");
    const organizationId = req.headers.get("X-Organization-ID");

    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing API key" },
        { status: 401 },
      );
    }

    const url = new URL(req.url);
    const jobId = url.searchParams.get("job_id");

    if (!jobId) {
      return NextResponse.json(
        { error: "Missing job_id parameter" },
        { status: 400 },
      );
    }

    const backendUrl = new URL(`${BACKEND_URL}/api/invoices/status`);
    backendUrl.searchParams.set("jobId", jobId);

    const response = await fetch(backendUrl.toString(), {
      method: "GET",
      headers: {
        "X-API-Key": apiKey,
        ...(organizationId ? { "X-Organization-ID": organizationId } : {}),
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        { error: `Failed to check job status: ${errorText}` },
        { status: response.status },
      );
    }

    const data = await response.json();

    // Backend trả { jobId, status: "completed"|"processing"|"error" }
    // FE polling logic cần: { status: "SUCCESS"|"PENDING"|"ERROR"|"CANCELLED" }
    const statusMap: Record<string, string> = {
      completed: "SUCCESS",
      processing: "PENDING",
      error: "ERROR",
    };

    return NextResponse.json({
      status: statusMap[data.status] ?? data.status.toUpperCase(),
      jobId: data.jobId,
      message: data.message,
    });
  } catch (error) {
    console.error("Error checking job status:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Internal server error checking job status",
      },
      { status: 500 },
    );
  }
}
