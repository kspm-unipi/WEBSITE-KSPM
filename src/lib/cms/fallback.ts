import "server-only";
import type { Model } from "mongoose";

/**
 * Fallback CONTENT hanya dipakai saat koleksi belum pernah diisi.
 * Bila koleksi sudah punya data tetapi hasil filter kosong (misalnya semua
 * artikel di-unpublish), website harus menampilkan kondisi kosong tersebut.
 */
export async function hasNoDocuments(model: Model<any>): Promise<boolean> {
  return (await model.estimatedDocumentCount()) === 0;
}
