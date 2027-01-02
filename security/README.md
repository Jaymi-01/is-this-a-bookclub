# Local security checks

The Git hooks use Git and Node.js. Biome is pinned in security/tools for reproducible local formatting and linting. Setup requires npm, and checks work offline after installation.
For a fresh clone, review the scripts here and run the following from the
repository root in Git Bash or a Unix shell. If you use core.hooksPath or
already have hooks, integrate these checks with those hooks instead.

```sh
git config --get core.hooksPath
mkdir -p .git/hooks
cp -n security/*.cjs security/pre-* security/biome.json security/tools/*.json .git/hooks/
(cd .git/hooks && npm ci --ignore-scripts --no-audit --no-fund)
chmod +x .git/hooks/pre-commit .git/hooks/pre-push
git hook run pre-commit
```

The installed copies stay fixed when branches change. Review changes before
updating those copies. The commit hook scans the staged tree. The push hook
checks outgoing commits and rejects deletion or non-fast-forward updates of
master. A missing remote base may require a fetch first.

Run `node .git/hooks/scan.cjs` to check staged files manually. The checks
flag environment files except .env.example, common credential formats,
unexpected package scripts, dynamic evaluation and obfuscation patterns.
They can miss malicious code and can flag harmless code. Never paste secrets
into an issue. Revoke exposed credentials even after removing them from Git.

Local hooks are bypassable. They do not protect other clones, web edits,
or incoming pulls. Repository checks also run on pushes and pull requests through GitHub Actions once the workflow is pushed.

Source and configuration lines may contain up to 500 Unicode characters.
Markdown and pnpm-lock.yaml are exempt from the length limit. The lockfile
also skips the whitespace check. Runs of 50 spaces or tabs before content,
200 Base64-like characters, and suspicious invisible controls are blocked.
Use escaped Unicode in source when needed. Joined emoji are allowed.
New branches are scanned from the last revision before these rules, plus
the entire proposed tip. Review package script changes in the scanner too.

Pre-commit scans before formatting, uses pinned Biome on staged JS and TS
outside security/, and scans again with the hard line limit. Formatting is
applied to entire staged files. If formatting would affect a partially staged
file the hook stops without staging your other edits. Syntax errors, duplicate
keys, unreachable code and debugger statements block the commit. Loose equality
is a warning. Pre-push checks security without modifying pushed files.
