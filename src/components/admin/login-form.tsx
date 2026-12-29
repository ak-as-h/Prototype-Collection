"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock, ShieldCheck } from "lucide-react";
import { ReachUsLogo } from "@/components/brand/reachus-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminLoginForm({
  authMode,
  configured,
}: {
  authMode: "supabase" | "local";
  configured: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 py-12">
      <div className="mb-8">
        <ReachUsLogo subtitle="Admin Portal" />
      </div>

      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-1.5 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white mb-1">
            <Lock className="h-4 w-4" />
          </div>
          <CardTitle className="text-xl">Administrator Sign In</CardTitle>
          <CardDescription>
            Sign in to manage prototypes, import spreadsheets, review drafts, and respond to client enquiries.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!configured ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">Authentication setup required</p>
                  <p className="mt-1">
                    Configure <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
                    <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{" "}
                    <code className="rounded bg-amber-100 px-1">SUPABASE_SERVICE_ROLE_KEY</code> for Supabase Auth, or set{" "}
                    <code className="rounded bg-amber-100 px-1">ADMIN_EMAIL</code> and{" "}
                    <code className="rounded bg-amber-100 px-1">ADMIN_PASSWORD</code> in{" "}
                    <code className="rounded bg-amber-100 px-1">.env.local</code> for local access.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Email Address</Label>
              <Input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                placeholder="admin@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={loading || !configured}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" />
                  Signing in…
                </>
              ) : (
                "Sign In to Admin Panel"
              )}
            </Button>
          </form>

          <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Auth Mode:{" "}
            <span className="font-medium text-slate-700">
              {authMode === "supabase" ? "Supabase Auth" : "Local Environment Auth"}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
