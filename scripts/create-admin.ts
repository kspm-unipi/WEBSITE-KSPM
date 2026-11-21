import { loadLocalEnv } from "./load-env.ts";
import {
  connectDatabase,
  disconnectDatabase,
  pingDatabase,
} from "./mongo.ts";
import { AdminModel } from "../src/models/Admin.ts";
import type { AdminRole } from "../src/lib/validation/common.ts";

loadLocalEnv();

const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? "";
const name = (process.env.ADMIN_NAME ?? "Super Admin KSPM UNIPI").trim();
const roleValue = (process.env.ADMIN_ROLE ?? "super_admin").trim();
const force = process.env.ADMIN_FORCE === "1";

function fail(message: string): never {
  console.error(`\n[admin] ${message}\n`);
  process.exit(1);
}

if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  fail("ADMIN_EMAIL belum diisi dengan email yang valid di .env.local.");
}

if (
  password.length < 12 ||
  password.length > 72 ||
  !/[a-z]/.test(password) ||
  !/[A-Z]/.test(password) ||
  !/[0-9]/.test(password)
) {
  fail(
    "ADMIN_PASSWORD wajib 12-72 karakter dan mengandung huruf besar, huruf kecil, serta angka.",
  );
}

if (!["super_admin", "admin", "editor", "viewer"].includes(roleValue)) {
  fail("ADMIN_ROLE harus salah satu: super_admin, admin, editor, viewer.");
}

const role = roleValue as AdminRole;

const { default: bcrypt } = await import("bcryptjs");

async function main(): Promise<void> {
  await connectDatabase();
  const ping = await pingDatabase();

  const existing = await AdminModel.findOne({ email, deletedAt: null });

  if (existing && !force) {
    console.log(
      `\nAkun ${email} sudah ada (role: ${existing.role}). Tidak ada perubahan.`,
    );
    console.log(
      "Untuk memperbarui password akun ini, jalankan ulang dengan ADMIN_FORCE=1.\n",
    );
  } else {
    const passwordHash = await bcrypt.hash(password, 12);

    if (existing) {
      await AdminModel.updateOne(
        { _id: existing._id },
        {
          $set: {
            name,
            role,
            passwordHash,
            isActive: true,
            deletedAt: null,
            status: "published",
          },
          $inc: { tokenVersion: 1 },
          $unset: { resetTokenHash: "", resetTokenExpiresAt: "" },
        },
      );
      console.log(`\nAkun ${email} diperbarui menjadi role ${role}.`);
    } else {
      await AdminModel.create({
        name,
        email,
        passwordHash,
        role,
        isActive: true,
        status: "published",
        tokenVersion: 0,
      });
      console.log(`\nSuper Admin baru dibuat dengan role ${role}.`);
    }

    console.log("Password tidak pernah ditampilkan oleh skrip ini.");
  }

  await AdminModel.createIndexes();

  console.log(`Email : ${email}`);
  console.log(`Role  : ${role}`);
  console.log(`Ping DB: ${ping} ms\n`);

  await disconnectDatabase();
}

main().catch(async (error: unknown) => {
  console.error(
    "\n[admin] gagal:",
    error instanceof Error ? error.message : "kesalahan tidak diketahui",
    "\n",
  );
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
