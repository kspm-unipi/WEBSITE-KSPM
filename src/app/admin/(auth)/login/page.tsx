import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/auth/AuthShell";
import { LoginForm } from "@/components/admin/auth/LoginForm";

export const metadata: Metadata = {
  title: "Masuk Dashboard",
  robots: { index: false, follow: false },
};

function safeCallback(value: string | undefined): string {
  if (!value) return "/admin";
  if (!value.startsWith("/admin") || value.startsWith("//")) return "/admin";
  return value;
}

function missingRuntimeConfig(): string[] {
  const missing: string[] = [];

  if (!process.env.MONGODB_URI?.trim()) missing.push("MONGODB_URI");
  if (
    !(process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim())
  ) {
    missing.push("AUTH_SECRET / NEXTAUTH_SECRET");
  }

  return missing;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;

  return (
    <AuthShell
      title="Masuk ke dashboard"
      description="Gunakan email dan password akun administrator KSPM UNIPI."
    >
      <LoginForm
        callbackUrl={safeCallback(callbackUrl)}
        configIssues={missingRuntimeConfig()}
      />
    </AuthShell>
  );
}
