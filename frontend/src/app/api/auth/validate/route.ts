import { NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:8000";

export async function POST(request: Request) {
  const { apiKey } = await request.json();

  if (!apiKey || apiKey.trim() === "") {
    return NextResponse.json({ keyStatus: "invalid" }, { status: 401 });
  }

  try {
    const response = await fetch(`${BACKEND_URL}/api/auth/validate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ apiKey: apiKey }),
    });

    const data = await response.json();

    if (data.valid) {
      return NextResponse.json({
        keyStatus: "valid",
        projectId: data.projectId,
        organizationId: data.organizationId,
      });
    }

    return NextResponse.json({ keyStatus: "invalid" }, { status: 401 });
  } catch (error) {
    console.error("Error validating API key:", error);
    return NextResponse.json({ keyStatus: "invalid" }, { status: 401 });
  }
}
