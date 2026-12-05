import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { apiError, apiSuccess, hasSameOrigin, requireStaff } from "@/lib/api";

export const runtime = "nodejs";

const maxBytes = 3 * 1024 * 1024;

function imageExtension(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return "png";
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return apiError("Requête non autorisée.", 403);
  if (!(await requireStaff())) return apiError("Authentification requise.", 401);

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) return apiError("Sélectionnez une image.");
  if (file.size < 1 || file.size > maxBytes) {
    return apiError("L'image doit peser au maximum 3 Mo.");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = imageExtension(bytes);
  if (!extension) {
    return apiError("Formats acceptés : JPEG, PNG ou WebP.");
  }

  const directory = path.join(process.cwd(), "public", "uploads");
  await mkdir(directory, { recursive: true });
  const filename = `${randomUUID()}.${extension}`;
  await writeFile(path.join(directory, filename), bytes, { flag: "wx" });
  return apiSuccess({ imageUrl: `/uploads/${filename}` }, 201);
}
