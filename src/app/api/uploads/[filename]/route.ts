import { NextResponse } from "next/server";
import { readLocalUpload } from "@/lib/store/local-store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const file = readLocalUpload(filename);
  if (!file) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(file.buffer), {
    status: 200,
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
