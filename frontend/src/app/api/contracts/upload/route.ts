import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:8000";

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("X-API-Key");
    const indexId = req.headers.get("X-Index-ID");
    const projectId = req.headers.get("X-Project-ID");
    const organizationId = req.headers.get("X-Organization-ID");

    if (!apiKey || !indexId || !projectId || !organizationId) {
      return NextResponse.json(
        { error: "Missing required headers" },
        { status: 401 },
      );
    }

    // Parse multipart form data từ frontend
    const formData = await req.formData();
    const files: File[] = [];
    let index = 0;
    while (formData.has(`file_${index}`)) {
      const file = formData.get(`file_${index}`) as File;
      if (file) files.push(file);
      index++;
    }

    if (files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    // Build form data mới cho backend (dùng field "files" theo API C#)
    const backendFormData = new FormData();
    files.forEach((file) => {
      backendFormData.append("files", file);
    });

    const response = await fetch(`${BACKEND_URL}/api/contracts/upload`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "X-Index-ID": indexId,
        "X-Project-ID": projectId,
        "X-Organization-ID": organizationId,
      },
      body: backendFormData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Backend upload failed: ${errorText}`);
    }

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error processing upload:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Internal server error processing upload",
      },
      { status: 500 },
    );
  }
}
