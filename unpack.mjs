// Opens the encrypted source archive: node unpack.mjs <archive> <folder>   (key: BUILD_KEY)
// seal: node unpack.mjs --seal <file> <output>      open one file: node unpack.mjs --open <file> <output>
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const key = Buffer.from(process.env.BUILD_KEY ?? "", "hex");
if (key.length !== 32) { console.error("BUILD_KEY is missing"); process.exit(1); }
const seal = data => {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
};
const open = data => {
  const d = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  d.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([d.update(data.subarray(28)), d.final()]);
};
const [a, b, c] = process.argv.slice(2);
if (a === "--seal") writeFileSync(c, seal(readFileSync(b)));
else if (a === "--open") writeFileSync(c, open(readFileSync(b)));
else {
  mkdirSync(b, { recursive: true });
  execFileSync("tar", ["-xzf", "-", "-C", b], { input: open(readFileSync(a)), maxBuffer: 1 << 28, stdio: ["pipe", "inherit", "inherit"] });
}
