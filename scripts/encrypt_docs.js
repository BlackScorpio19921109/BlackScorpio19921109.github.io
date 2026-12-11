#!/usr/bin/env node
/**
 * Encrypt the private documents for password-protected reading on the site.
 *
 * Every *.html file in private-docs/ is encrypted into docs/<name>.html.enc,
 * and a small encrypted index (docs/index.enc) lists the documents by title.
 * Only the encrypted files are meant to be committed; private-docs/ is ignored
 * by git and must never be published.
 *
 * Encryption: AES-256-GCM, key derived from the password with PBKDF2-SHA256.
 * The password is read from the DOCS_PASSWORD environment variable or asked
 * for interactively. It is never written to disk or printed.
 *
 * Usage:
 *     node scripts/encrypt_docs.js
 *     DOCS_PASSWORD='...' node scripts/encrypt_docs.js
 */
"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SOURCE_DIR = path.join(ROOT, "private-docs");
const TARGET_DIR = path.join(ROOT, "docs");
const MAGIC = Buffer.from("PVDOC1", "ascii");
const ITERATIONS = 600000;
const MIN_PASSWORD_LENGTH = 8;

function encrypt(plain, key, salt) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final(), cipher.getAuthTag()]);
  const header = Buffer.alloc(10);
  MAGIC.copy(header, 0);
  header.writeUInt32BE(ITERATIONS, 6);
  return Buffer.concat([header, salt, iv, body]);
}

function readPassword() {
  if (process.env.DOCS_PASSWORD) {
    return Promise.resolve(process.env.DOCS_PASSWORD);
  }
  return new Promise((resolve) => {
    process.stdout.write("Password for the private documents: ");
    process.stdin.setEncoding("utf8");
    let value = "";
    const finish = () => {
      process.stdout.write("\n");
      resolve(value);
    };
    if (!process.stdin.isTTY) {
      process.stdin.on("data", (chunk) => (value += chunk)).on("end", () => resolve(value.trim()));
      return;
    }
    // Raw mode keeps the typed characters from being echoed.
    process.stdin.setRawMode(true);
    process.stdin.on("data", (char) => {
      if (char === "\r" || char === "\n") {
        process.stdin.setRawMode(false);
        finish();
      } else if (char === "\u0003") {
        process.exit(1);
      } else if (char === "\u007f" || char === "\b") {
        value = value.slice(0, -1);
      } else {
        value += char;
      }
    });
  });
}

async function main() {
  const password = await readPassword();
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`the password must have at least ${MIN_PASSWORD_LENGTH} characters`);
  }

  const files = fs
    .readdirSync(SOURCE_DIR)
    .filter((name) => name.endsWith(".html"))
    .sort();
  if (files.length === 0) {
    throw new Error(`no *.html documents found in ${SOURCE_DIR}`);
  }

  const salt = crypto.randomBytes(16);
  const key = crypto.pbkdf2Sync(password, salt, ITERATIONS, 32, "sha256");
  const manifest = [];

  fs.mkdirSync(TARGET_DIR, { recursive: true });
  for (const name of files) {
    const plain = fs.readFileSync(path.join(SOURCE_DIR, name));
    const html = plain.toString("utf8");
    const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
    const id = name.replace(/\.html$/, "");
    manifest.push({ id, title: titleMatch ? titleMatch[1].trim() : id });
    fs.writeFileSync(path.join(TARGET_DIR, `${name}.enc`), encrypt(plain, key, salt));
    console.log(`encrypted ${name} -> docs/${name}.enc`);
  }
  fs.writeFileSync(
    path.join(TARGET_DIR, "index.enc"),
    encrypt(Buffer.from(JSON.stringify({ documents: manifest }), "utf8"), key, salt)
  );
  console.log("encrypted index -> docs/index.enc");
}

main().catch((error) => {
  console.error(`error: ${error.message}`);
  process.exit(1);
});
