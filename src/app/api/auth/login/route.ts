import { NextResponse } from "next/server";
import { z } from "zod";
import {
  attachLocalSessionCookie,
  isLocalAdminConfigured,
  verifyLocalCredentials,
} from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Please enter your password"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login credentials." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    if (!isLocalAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            "Administrator authentication is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local.",
        },
        { status: 503 }
      );
    }

    if (!verifyLocalCredentials(email, password)) {
      return NextResponse.json(
        { error: "Invalid administrator email or password." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      user: {
        id: "local-admin",
        email: email.trim(),
        role: "admin",
        authMode: "local",
      },
    });
    attachLocalSessionCookie(res, email.trim(), req);
    return res;
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
