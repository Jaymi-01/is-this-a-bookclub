// Scan Git objects only. Never import application code or print matched secrets.
const { execFileSync } = require("node:child_process");
const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8" }).trimEnd();
const seen = new Set();
const approved = {
  dev: "next dev",
  build: "next build",
  start: "next start",
  lint: "eslint",
  format: "prettier --write .",
};
const rules = [
  [
    /(?:\\(?:x[\da-f]{2}|u[\da-f]{4})){10,}|\b_0x[a-f\d]{4,}|[A-Za-z0-9+/]{200}/i,
    "possible obfuscation",
  ],
  [
    /\b(?:eval|Function|atob)\s*(?:\?\.)?\s*\(|\bvm\.runIn\w+Context\s*\(|\bAUTH_API_KEY\b|woj[i]ech3487/i,
    "dynamic execution or known loader",
  ],
  [
    /\b(?:gh[pousr]_[\w]{30,}|github_pat_[\w]{40,}|AIza[\w-]{35}|(?:AKIA|ASIA)[A-Z0-9]{16})|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|password|token|secret)\s*[:=]\s*["']?(?!replace_with_)[\w+/=-]{24,}/i,
    "possible credential",
  ],
];

function scan(tree) {
  const files = [];
  const required = new Set(["package.json", ".gitignore"]);
  for (const entry of git("ls-tree", "-rz", tree).split("\0").filter(Boolean)) {
    const [meta, ...parts] = entry.split("\t");
    const name = parts.join("\t");
    const [mode, type, id] = meta.split(" ");
    required.delete(name);
    const fail = (reason) => {
      console.error(tree.slice(0, 8), JSON.stringify(name), reason);
      process.exitCode = 1;
    };
    if (type !== "blob" || mode === "120000") {
      fail("unexpected link or submodule");
      continue;
    }
    if (/(^|\/)\.env($|\.)/i.test(name) && !/(^|\/)\.env\.example$/.test(name))
      fail("private environment file");
    if (seen.has(id + name)) continue;
    seen.add(id + name);
    files.push({ id, name, fail });
  }
  if (required.size) throw Error("Missing required project files");
  if (!files.length) return;
  const data = execFileSync("git", ["cat-file", "--batch"], {
    input: files.map((f) => f.id + "\n").join(""),
    maxBuffer: 64 * 1024 * 1024,
  });
  let pos = 0;
  for (const { name, fail } of files) {
    const end = data.indexOf(10, pos);
    const size = Number(data.toString("ascii", pos, end).split(" ")[2]);
    const bytes = data.subarray(end + 1, end + 1 + size);
    pos = end + 2 + size;
    if (bytes.includes(0)) {
      if (!/\.(png|jpg|webp|gif|ico)$/i.test(name)) fail("unexpected binary");
      continue;
    }
    const text = bytes.toString();
    if (name === "package.json") {
      const scripts = JSON.parse(text).scripts || {};
      if (
        Object.keys(scripts).length !== Object.keys(approved).length ||
        Object.entries(approved).some(([k, v]) => scripts[k] !== v)
      )
        fail("unapproved package scripts");
    }
    if (name === ".gitignore" && !text.split(/\r?\n/).includes(".env*"))
      fail("missing environment exclusions");
    for (const [i, line] of text
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .entries()) {
      const report = (reason) => fail("line " + (i + 1) + " " + reason);
      if (name !== "pnpm-lock.yaml") {
        if (
          base !== "--before-format" &&
          !/\.md$/i.test(name) &&
          Array.from(line).length > 500
        )
          report("over 500 characters");
        if (/[\t ]{50,}\S/.test(line))
          report("hidden content after whitespace");
      }
      // Permit emoji joined with U+200D, including skin tones and variation selectors.
      const visible = line.replace(
        /(\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)\u200D(?=\p{Extended_Pictographic})/gu,
        "$1",
      );
      if (
        /[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/u.test(
          visible,
        )
      )
        report("invisible Unicode control");
      for (const [pattern, reason] of rules) {
        if (
          reason.startsWith("dynamic") &&
          (name === "pnpm-lock.yaml" || /^\s*(?:\/\/|\*)/.test(line))
        )
          continue;
        if (pattern.test(line)) report(reason);
      }
    }
  }
}
const [base, head] = process.argv.slice(2);
if (!head) scan(git("write-tree"));
else {
  for (const id of [base, head])
    if (!/^[a-f0-9]{40}$/.test(id)) throw Error("Invalid revision");
  // New refs have no remote base. Skip history predating these checks.
  const start = /^0+$/.test(base)
    ? "57246a2d458befe43901b8bb7cdf135bab8783bc"
    : base;
  const range = start + ".." + head;
  for (const id of git("rev-list", range).split("\n").filter(Boolean)) scan(id);
  scan(head);
}
if (!process.exitCode) console.log("Repository checks passed");
