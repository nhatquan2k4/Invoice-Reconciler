import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:8000";

export async function GET(request: NextRequest) {
  try {
    const apiKey = request.headers.get("X-API-Key");
    const organizationId = request.headers.get("X-Organization-ID");
    const projectId = request.headers.get("X-Project-ID");
    const indexId = request.headers.get("X-Index-ID");

    if (!apiKey || !organizationId || !projectId || !indexId) {
      return NextResponse.json(
        { error: "Missing required headers" },
        { status: 400 },
      );
    }

    const response = await fetch(`${BACKEND_URL}/api/contracts/list`, {
      method: "GET",
      headers: {
        "X-API-Key": apiKey,
        "X-Organization-ID": organizationId,
        "X-Project-ID": projectId,
        "X-Index-ID": indexId,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json(
        { error: "Failed to fetch contracts", details: error },
        { status: response.status },
      );
    }

    const data = await response.json();

    // Backend trả { contracts: [{id, name, metadata}], total }
    // FE component cần [{id, friendlyName, fileName, markdown}]
    const contracts = (data.contracts || []).map((doc: any) => ({
      id: doc.id,
      friendlyName: doc.metadata?.friendlyName || null,
      fileName: doc.name || doc.metadata?.file_name || "Unknown file",
      markdown: doc.metadata?.text || null,
    }));

    return NextResponse.json(contracts);
  } catch (error) {
    console.error("Error in contracts list:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
