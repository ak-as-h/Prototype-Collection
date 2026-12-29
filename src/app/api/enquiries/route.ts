import { NextResponse } from "next/server";
import { z } from "zod";
import { createEnquiry } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

const enquirySchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  companyName: z.string().trim().max(150).optional().default(""),
  email: z.string().trim().email("Please enter a valid email address").max(180),
  phone: z.string().trim().max(40).optional().default(""),
  projectId: z.string().trim().nullable().optional(),
  interestedProject: z.string().trim().max(180).optional().default(""),
  industry: z.string().trim().max(120).optional().default(""),
  requirements: z
    .string()
    .trim()
    .min(10, "Please describe your business requirements (at least 10 characters)")
    .max(3000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Please check your form details.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const enquiry = await createEnquiry({
      ...parsed.data,
      projectId: parsed.data.projectId || null,
    });

    return NextResponse.json(
      {
        id: enquiry.id,
        message: "Thank you. Your enquiry has been received by the ReachUs team.",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
