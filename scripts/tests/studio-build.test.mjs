import test from "node:test"
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"

test("Vercel keeps the Git checkout for the pre-install comparison", () => {
  const ignore = readFileSync(".vercelignore", "utf8")
  assert.doesNotMatch(ignore, /^\s*\/?\.git\/?\s*$/m)
})

test("Vercel compares all Studio inputs since the last successful main build", t => {
  const cwd = mkdtempSync(join(tmpdir(), "studio-build-"))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim()
  const commit = (path, value = "test") => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true })
    writeFileSync(join(cwd, path), value)
    git("add", path)
    git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", path)
    return git("rev-parse", "HEAD")
  }
  const decision = (base, branch = "main") => {
    const result = spawnSync(process.execPath, [resolve("scripts/ignore-studio-build.mjs")], {
      cwd, encoding: "utf8",
      env: { ...process.env, VERCEL_GIT_PREVIOUS_SHA: base, VERCEL_GIT_COMMIT_REF: branch },
    })
    assert.equal(result.stderr, "")
    return result.status
  }

  git("init", "-q")
  const first = commit("package.json", "{}")
  assert.equal(decision(""), 1)
  assert.equal(decision(first), 0)
  commit("data/discogs-collection.json")
  commit("content/profile.ts")
  commit("public/asset/life-images/test.jpg")
  commit("publishing/README.md")
  commit("package.json", JSON.stringify({ scripts: { "test:discogs": "test" } }))
  assert.equal(decision(first), 0)

  const studio = commit("studio/components/body-input.tsx")
  commit("components/layout/site-navbar.tsx")
  assert.equal(decision(first), 1)
  assert.equal(decision(first, "feature/studio"), 0)
  assert.equal(decision(studio), 0)
  const api = commit("publishing/src/pages/api/comments.ts")
  assert.equal(decision(studio), 1)
  const preview = commit("src/components/blog/Article.astro")
  assert.equal(decision(api), 1)
  const deps = commit("package-lock.json")
  assert.equal(decision(preview), 1)
  git("mv", "studio/components/body-input.tsx", "old.tsx")
  commit("README.md")
  assert.equal(decision(deps), 1)
})
