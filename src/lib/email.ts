import "server-only";

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Pengiriman email opsional melalui Resend (REST, tanpa dependensi).
 * Bila kredensial belum diset, fungsi mengembalikan false dan pemanggil
 * tetap memberi respons generik kepada pengguna.
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
}: SendEmailInput): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) return false;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    });

    return response.ok;
  } catch {
    return false;
  }
}

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
): Promise<boolean> {
  return sendEmail({
    to,
    subject: "Reset Password Dashboard KSPM UNIPI",
    text: `Anda meminta reset password dashboard KSPM UNIPI. Buka tautan berikut dalam 1 jam: ${resetUrl}. Abaikan email ini jika bukan Anda yang meminta.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0c1527">
        <div style="background:#050f24;color:#fff;border-radius:16px;padding:24px">
          <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#f2cb5b">KSPM UNIPI</p>
          <h1 style="margin:8px 0 0;font-size:22px">Reset password dashboard</h1>
        </div>
        <p style="font-size:14px;line-height:1.7">Kami menerima permintaan reset password untuk akun <strong>${to}</strong>.</p>
        <p style="font-size:14px;line-height:1.7">Klik tombol berikut untuk membuat password baru. Tautan berlaku 1 jam.</p>
        <p style="margin:24px 0">
          <a href="${resetUrl}" style="background:#3348e6;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:700;font-size:13px">Buat password baru</a>
        </p>
        <p style="font-size:12px;color:#64748b">Abaikan email ini jika Anda tidak meminta reset password. Password lama tetap berlaku sampai tautan ini dipakai.</p>
      </div>
    `,
  });
}
