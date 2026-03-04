import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:8000";

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("X-API-Key");
    const organizationId = req.headers.get("X-Organization-Id");
    const projectId = req.headers.get("X-Project-Id");

    if (!apiKey) {
      return NextResponse.json(
        { error: "API key is required" },
        { status: 401 },
      );
    }
    if (!organizationId) {
      return NextResponse.json(
        { error: "Organization ID is required" },
        { status: 401 },
      );
    }
    if (!projectId) {
      return NextResponse.json(
        { error: "Project ID is required" },
        { status: 401 },
      );
    }

    const response = await fetch(`${BACKEND_URL}/api/initialize/get-indexId`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "X-Organization-ID": organizationId,
        "X-Project-ID": projectId,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Backend initialize error:", errorText);
      return NextResponse.json(
        { error: "Failed to initialize pipeline" },
        { status: response.status },
      );
    }

    const data = await response.json();

    // Backend trả { message, indexId } → FE cần { index_id }
    return NextResponse.json({
      index_id: data.indexId,
    });
  } catch (error) {
    console.error("Error in initialize endpoint:", error);
    return NextResponse.json(
      { error: "Internal server error during initialization" },
      { status: 500 },
    );
  }
}
