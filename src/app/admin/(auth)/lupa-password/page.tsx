import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/admin/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Lupa Password",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Lupa password"
      description="Masukkan email akun administrator. Kami akan mengirim instruksi reset bila email terdaftar."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
