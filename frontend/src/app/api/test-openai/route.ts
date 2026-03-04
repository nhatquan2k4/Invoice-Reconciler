import { NextResponse } from "next/server";

export async function GET() {
  try {
    const response = await fetch("https://api.openai.com/v1/models", {
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
    });

    if (response.ok) {
      return NextResponse.json({
        status: "OpenAI key is valid",
        keyPresent: !!process.env.OPENAI_API_KEY,
      });
    } else {
      const error = await response.text();
      return NextResponse.json(
        {
          status: "OpenAI key is invalid",
          error,
          keyPresent: !!process.env.OPENAI_API_KEY,
        },
        { status: 401 },
      );
    }
  } catch (error) {
    return NextResponse.json(
      {
        status: "Error testing OpenAI key",
        error: String(error),
      },
      { status: 500 },
    );
  }
}
