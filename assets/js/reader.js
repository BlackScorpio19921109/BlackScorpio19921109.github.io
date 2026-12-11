/* Reader for the password-protected documents.
 *
 * The site only publishes encrypted files (see scripts/encrypt_docs.js).
 * The password is turned into a key in the browser and the documents are
 * decrypted locally; they never exist as plain text on the server.
 */
(function () {
  "use strict";

  const config = window.SITE_CONFIG || {};
  const strings = config.i18n || {};
  const DEFAULT_LANG = "zh";
  /* The derived key is kept for this tab only; closing the tab locks again. */
  const KEY_STORAGE = "private-docs-key";
  const MAGIC = "PVDOC1";
  /* File layout: magic (6) | iterations (4) | salt (16) | iv (12) | data. */
  const SALT_START = 10;
  const IV_START = 26;
  const DATA_START = 38;

  const requested = new URLSearchParams(window.location.search).get("doc");

  /* ---------------------------------------------------------- storage -- */

  function read(storage, key) {
    try {
      return storage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function write(storage, key, value) {
    try {
      storage.setItem(key, value);
    } catch (error) {
      /* Storage unavailable: the key is only kept for this page. */
    }
  }

  function remove(storage, key) {
    try {
      storage.removeItem(key);
    } catch (error) {
      /* Nothing to clean up. */
    }
  }

  /* --------------------------------------------------------- language -- */

  function initialLang() {
    const saved = read(window.localStorage, "preferred-lang");
    if (saved === "zh" || saved === "en") {
      return saved;
    }
    return (navigator.language || "").toLowerCase().indexOf("zh") === 0 ? "zh" : "en";
  }

  const lang = initialLang();

  function t(key) {
    const table = strings[lang] || {};
    if (Object.prototype.hasOwnProperty.call(table, key)) {
      return table[key];
    }
    const fallback = strings[DEFAULT_LANG] || {};
    return Object.prototype.hasOwnProperty.call(fallback, key) ? fallback[key] : key;
  }

  function applyLanguage() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title =
      t("docs.reader.title") + " · " + ((config.github && config.github.username) || "");
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      element.textContent = t(element.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-attr]").forEach((element) => {
      const [attribute, key] = element.getAttribute("data-i18n-attr").split(":");
      element.setAttribute(attribute, t(key));
    });
  }

  /* ------------------------------------------------------ encryption -- */

  function toBase64(bytes) {
    let binary = "";
    for (let index = 0; index < bytes.length; index += 1) {
      binary += String.fromCharCode(bytes[index]);
    }
    return window.btoa(binary);
  }

  function fromBase64(text) {
    const binary = window.atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  }

  function parseFile(buffer, name) {
    const bytes = new Uint8Array(buffer);
    let magic = "";
    for (let index = 0; index < MAGIC.length; index += 1) {
      magic += String.fromCharCode(bytes[index]);
    }
    if (magic !== MAGIC) {
      throw new Error(name + " is not an encrypted document");
    }
    const iterations =
      (((bytes[6] * 256 + bytes[7]) * 256 + bytes[8]) * 256 + bytes[9]) >>> 0;
    return {
      iterations,
      salt: bytes.subarray(SALT_START, IV_START),
      iv: bytes.subarray(IV_START, DATA_START),
      data: bytes.subarray(DATA_START),
    };
  }

  async function fetchEncrypted(name) {
    const response = await window.fetch(name);
    if (!response.ok) {
      throw new Error("load-failed");
    }
    return parseFile(await response.arrayBuffer(), name);
  }

  function deriveKey(password, salt, iterations) {
    const subtle = window.crypto.subtle;
    return subtle
      .importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
        "deriveKey",
      ])
      .then((material) =>
        subtle.deriveKey(
          { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
          material,
          { name: "AES-GCM", length: 256 },
          true,
          ["decrypt"]
        )
      );
  }

  function importKey(raw) {
    return window.crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, true, [
      "decrypt",
    ]);
  }

  async function decryptFile(file, key) {
    const plain = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: file.iv },
      key,
      file.data
    );
    return new TextDecoder("utf-8").decode(plain);
  }

  /* ---------------------------------------------------------- unlock -- */

  /* Opens the encrypted index and returns its document list and the key.
     A wrong password fails the integrity check of AES-GCM. */
  async function unlock(password) {
    const index = await fetchEncrypted("index.enc");
    let key = null;

    const saved = password ? null : read(window.sessionStorage, KEY_STORAGE);
    if (saved) {
      key = await importKey(fromBase64(saved));
      try {
        await decryptFile(index, key);
      } catch (error) {
        key = null;
      }
    }

    if (!key) {
      key = await deriveKey(password, index.salt, index.iterations);
      try {
        await decryptFile(index, key);
      } catch (error) {
        remove(window.sessionStorage, KEY_STORAGE);
        throw new Error("wrong-password");
      }
    }

    const raw = new Uint8Array(await window.crypto.subtle.exportKey("raw", key));
    write(window.sessionStorage, KEY_STORAGE, toBase64(raw));
    const documents = JSON.parse(await decryptFile(index, key)).documents || [];
    return { documents, key };
  }

  async function openDocument(id, key) {
    const name = id + ".html.enc";
    return decryptFile(await fetchEncrypted(name), key);
  }

  /* ---------------------------------------------------------- display -- */

  function show(id) {
    document.getElementById(id).hidden = false;
  }

  function hide(id) {
    document.getElementById(id).hidden = true;
  }

  function report(message) {
    hide("working");
    show("form");
    const error = document.getElementById("error");
    error.textContent = message;
    show("error");
  }

  /* Links between the plaintext documents point at *.html files; on the site
     they have to open through this reader instead. */
  function rewriteLinks(html, documents) {
    return documents.reduce(
      (result, item) =>
        result.split('href="' + item.id + '.html"').join('href="reader.html?doc=' + item.id + '"'),
      html
    );
  }

  function listDocuments(documents) {
    const list = document.getElementById("list");
    list.innerHTML = "";
    documents.forEach((item) => {
      const entry = document.createElement("li");
      entry.className = "card";
      const link = document.createElement("a");
      link.href = "reader.html?doc=" + encodeURIComponent(item.id);
      link.textContent = item.title;
      entry.appendChild(link);
      list.appendChild(entry);
    });
    hide("working");
    show("list");
  }

  async function showUnlocked(documents, key) {
    const wanted = documents.find((item) => item.id === requested);
    if (!wanted) {
      listDocuments(documents);
      return;
    }
    const html = rewriteLinks(await openDocument(wanted.id, key), documents);
    showDocument(html);
  }

  /* Puts the decrypted page in place of the reader. The address stays on
     reader.html, so the page's relative links (stylesheets, the homepage)
     keep working, and scripts are started again because parsed scripts
     do not run on their own. */
  function showDocument(html) {
    const page = new DOMParser().parseFromString(html, "text/html");
    document.replaceChild(page.documentElement, document.documentElement);
    document.querySelectorAll("script").forEach((existing) => {
      const copy = document.createElement("script");
      existing.getAttributeNames().forEach((name) => {
        copy.setAttribute(name, existing.getAttribute(name));
      });
      copy.textContent = existing.textContent;
      existing.replaceWith(copy);
    });
  }

  function attempt(password) {
    hide("form");
    hide("error");
    show("working");
    return unlock(password)
      .then((result) => showUnlocked(result.documents, result.key))
      .catch((error) => {
        if (password === null) {
          /* The remembered key no longer works: ask for the password again. */
          hide("working");
          show("form");
          return;
        }
        report(
          error.message === "wrong-password" ? t("docs.reader.wrong") : t("docs.reader.unavailable")
        );
      });
  }

  function start() {
    applyLanguage();
    document.getElementById("form").addEventListener("submit", (event) => {
      event.preventDefault();
      attempt(document.getElementById("password").value);
    });
    /* Returning to the reader in the same tab: the key is still available. */
    if (read(window.sessionStorage, KEY_STORAGE)) {
      attempt(null);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
