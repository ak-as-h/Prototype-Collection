import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { listIndustries, saveIndustry } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

const schema = z.object({
  name: z.string().trim().min(2, "Industry name is required").max(100),
  description: z.string().trim().max(500).optional().default(""),
  aliases: z.array(z.string().trim()).optional().default([]),
  icon: z.string().trim().max(40).optional().default("Layers"),
});

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const industries = await listIndustries();
    return NextResponse.json({ industries });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid industry payload." },
        { status: 400 }
      );
    }
    const industry = await saveIndustry(parsed.data);
    return NextResponse.json({ industry }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 400 });
  }
}
