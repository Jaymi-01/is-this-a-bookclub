const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const files = git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z")
  .split("\0")
  .filter(
    (name) =>
      /\.[cm]?[jt]sx?$/i.test(name) &&
      !["security/", "node_modules/"].some((prefix) => name.startsWith(prefix)),
  );
const biome = path.join(__dirname, "node_modules/@biomejs/biome/bin/biome");
const changes = [];
for (const name of files) {
  const staged = git("show", ":" + name);
  const run = (command, input) => {
    const result = spawnSync(
      process.platform === "win32"
        ? path.join(
            __dirname,
            "node_modules/@biomejs/cli-win32-" + process.arch,
            "biome.exe",
          )
        : process.execPath,
      [
        ...(process.platform === "win32" ? [] : [biome]),
        command,
        ...(command === "format" ? ["--write"] : []),
        "--stdin-file-path=" + name,
      ],
      {
        cwd: __dirname,
        input,
        encoding: "utf8",
        stdio: ["pipe", "pipe", "inherit"],
        maxBuffer: 16 * 1024 * 1024,
      },
    );
    if (result.status !== 0) process.exit(1);
    return result.stdout;
  };
  let formatted;
  try {
    formatted = run("format", staged);
  } catch (error) {
    console.error("Biome could not format " + name, error.message);
    process.exit(1);
  }
  const temp = fs.mkdtempSync(path.join(__dirname, "lint-"));
  const copy = path.join(temp, path.basename(name));
  let status;
  try {
    fs.writeFileSync(copy, formatted);
    status = spawnSync(
      process.platform === "win32"
        ? path.join(
            __dirname,
            "node_modules/@biomejs/cli-win32-" + process.arch,
            "biome.exe",
          )
        : process.execPath,
      [...(process.platform === "win32" ? [] : [biome]), "lint", copy],
      {
        cwd: __dirname,
        stdio: "inherit",
      },
    ).status;
  } finally {
    fs.unlinkSync(copy);
    fs.rmdirSync(temp);
  }
  if (status !== 0) process.exit(1);
  if (!formatted || formatted === staged) continue;
  const current = fs.readFileSync(name, "utf8");
  if (
    fs.lstatSync(name).isSymbolicLink() ||
    current.replace(/\r\n/g, "\n") !== staged.replace(/\r\n/g, "\n")
  ) {
    throw Error(
      name +
        " has unstaged edits. Format and stage the intended changes manually.",
    );
  }
  changes.push({ name, current, formatted });
}
for (const { name, current, formatted } of changes) {
  if (fs.readFileSync(name, "utf8") !== current)
    throw Error("File changed during formatting");
  fs.writeFileSync(
    name,
    current.includes("\r\n") ? formatted.replace(/\r?\n/g, "\r\n") : formatted,
  );
  git("--literal-pathspecs", "add", "--", name);
  console.log("Formatted", name);
}
