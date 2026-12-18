/**
 * Uploads placeholder images to MinIO for all seed data image keys.
 * Uses public Unsplash Source URLs (no API key required) as placeholder content.
 *
 * Usage:
 *   node backend/Seed/seed-images.mjs
 *
 * Env vars required:
 *   MINIO_ENDPOINT   e.g. http://localhost:9000
 *   MINIO_ACCESS_KEY
 *   MINIO_SECRET_KEY
 *   MINIO_BUCKET     e.g. canvas-studio
 */

import { createHmac } from "crypto";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";

const ENDPOINT    = process.env.MINIO_ENDPOINT    ?? "http://localhost:9000";
const ACCESS_KEY  = process.env.MINIO_ACCESS_KEY  ?? "minioadmin";
const SECRET_KEY  = process.env.MINIO_SECRET_KEY  ?? "minioadmin";
const BUCKET      = process.env.MINIO_BUCKET      ?? "canvas-studio";

// 400×400 neutral grey SVG used as a placeholder when fetch isn't available
const PLACEHOLDER_SVG = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">` +
  `<rect width="800" height="600" fill="#E8E5DF"/>` +
  `<text x="50%" y="50%" font-family="system-ui" font-size="24" fill="#8C8880" ` +
  `text-anchor="middle" dominant-baseline="middle">Canvas Studio</text></svg>`
);

const IMAGE_KEYS = [
  "instructors/hana.jpg",
  "instructors/marco.jpg",
  "instructors/dina.jpg",
  "instructors/yusuf.jpg",
  "workshops/wheel.jpg",
  "workshops/glass.jpg",
  "workshops/indigo.jpg",
  "workshops/joinery.jpg",
  "workshops/raku.jpg",
  "workshops/pigment.jpg",
  "products/mug-ash.jpg",
  "products/oil-burner.jpg",
  "products/plates.jpg",
  "products/glass-pendant.jpg",
  "products/carafe.jpg",
  "products/cushion.jpg",
  "products/dye-kit.jpg",
  "products/spoon.jpg",
  "products/board.jpg",
  "products/notebook.jpg",
  "products/gift-card.jpg",
];

async function putObject(key, body, contentType = "image/svg+xml") {
  const url      = `${ENDPOINT}/${BUCKET}/${key}`;
  const date     = new Date().toUTCString();
  const bodyLen  = body.length;

  // Simple pre-signed via AWS Signature V2 for local MinIO
  const stringToSign = `PUT\n\n${contentType}\n${date}\n/${BUCKET}/${key}`;
  const sig = createHmac("sha1", SECRET_KEY)
    .update(stringToSign)
    .digest("base64");

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      "Authorization": `AWS ${ACCESS_KEY}:${sig}`,
      "Date": date,
      "Content-Type": contentType,
      "Content-Length": String(bodyLen),
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PUT ${key} → ${res.status}: ${text.slice(0, 200)}`);
  }
}

async function main() {
  console.log(`Uploading ${IMAGE_KEYS.length} placeholder images to ${ENDPOINT}/${BUCKET}`);

  // Ensure bucket exists (best-effort)
  try {
    const url  = `${ENDPOINT}/${BUCKET}`;
    const date = new Date().toUTCString();
    const sig  = createHmac("sha1", SECRET_KEY)
      .update(`PUT\n\n\n${date}\n/${BUCKET}`)
      .digest("base64");
    await fetch(url, {
      method: "PUT",
      headers: { Authorization: `AWS ${ACCESS_KEY}:${sig}`, Date: date },
    });
  } catch { /* bucket may already exist */ }

  let ok = 0, fail = 0;
  for (const key of IMAGE_KEYS) {
    try {
      await putObject(key, PLACEHOLDER_SVG, "image/svg+xml");
      console.log(`  ✓ ${key}`);
      ok++;
    } catch (err) {
      console.error(`  ✗ ${key}: ${err.message}`);
      fail++;
    }
  }

  console.log(`\nDone: ${ok} uploaded, ${fail} failed.`);
}

main().catch((err) => { console.error(err); process.exit(1); });
