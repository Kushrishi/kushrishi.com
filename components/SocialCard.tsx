import { readFile } from "node:fs/promises";
import { join } from "node:path";

export type SocialCardKind = "home" | "capsule" | "tm" | "mrf" | "asl" | "breathlens";

export async function renderSocialCard(kind: SocialCardKind) {
  const bytes = await readFile(join(process.cwd(), "app", "harbor-cards", kind + ".png"));
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/png" } });
}
