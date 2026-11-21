import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/auth/AuthShell";
import { ResetPasswordForm } from "@/components/admin/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <AuthShell
      title="Buat password baru"
      description="Tautan reset hanya dapat dipakai satu kali dan berlaku selama 1 jam."
    >
      <ResetPasswordForm token={(token ?? "").trim()} />
    </AuthShell>
  );
}
