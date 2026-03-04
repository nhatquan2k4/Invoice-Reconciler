import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:8000";

// POST /api/contracts/setname
// Body: { contractId: string, name: string }
export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("X-API-Key");
    const organizationId = req.headers.get("X-Organization-ID");
    const projectId = req.headers.get("X-Project-ID");
    const indexId = req.headers.get("X-Index-ID");

    if (!apiKey || !organizationId || !projectId || !indexId) {
      return NextResponse.json(
        { error: "Missing required headers" },
        { status: 400 },
      );
    }

    const body = await req.json();
    const { contractId, name } = body;

    if (!contractId) {
      return NextResponse.json(
        { error: "Missing contractId in request body" },
        { status: 400 },
      );
    }

    // Proxy tới backend setname endpoint
    const response = await fetch(`${BACKEND_URL}/api/contracts/setname`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "X-Organization-ID": organizationId,
        "X-Project-ID": projectId,
        "X-Index-ID": indexId,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ documentId: contractId, name: name || "" }),
    });

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json(
        { error: "Failed to set contract name", details: error },
        { status: response.status },
      );
    }

    const data = await response.json();
    return NextResponse.json({
      success: data.success,
      message: data.message,
    });
  } catch (error) {
    console.error("Error in setname endpoint:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
