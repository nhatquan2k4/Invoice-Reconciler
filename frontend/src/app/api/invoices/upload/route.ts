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

    // Parse multipart form data từ frontend (file_0, file_1, ...)
    const formData = await req.formData();
    const files: File[] = [];

    let index = 0;
    while (formData.has(`file_${index}`)) {
      const file = formData.get(`file_${index}`) as File;
      if (file instanceof File) files.push(file);
      index++;
    }

    // Fallback: thử đọc field "file"
    if (files.length === 0) {
      const formFiles = formData.getAll("file");
      files.push(...(formFiles.filter((f) => f instanceof File) as File[]));
    }

    if (files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    // Build form data mới cho backend (field "files" theo C# controller)
    const backendFormData = new FormData();
    files.forEach((file) => {
      backendFormData.append("files", file);
    });

    const response = await fetch(`${BACKEND_URL}/api/invoices/upload`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "X-Project-ID": projectId,
        "X-Organization-ID": organizationId,
      },
      body: backendFormData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Backend upload failed: ${errorText}`);
    }

    const data = await response.json();

    // Backend trả { message, files: [{fileName, jobId}] }
    // FE cần { message, files: [{fileName, job_id}] }
    const mappedFiles = (data.files || []).map(
      (f: { fileName: string; jobId: string }) => ({
        fileName: f.fileName,
        job_id: f.jobId,
      }),
    );

    return NextResponse.json({
      message: data.message,
      files: mappedFiles,
    });
  } catch (error) {
    console.error("Error processing invoice upload:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Internal server error processing invoice upload",
      },
      { status: 500 },
    );
  }
}
