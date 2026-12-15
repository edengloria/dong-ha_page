import { execFileSync } from "node:child_process"
import { isDeepStrictEqual } from "node:util"

// Vercel runs this before npm ci. Exit 0 skips a build, exit 1 requests one.
const inputs = [
  "studio/", "publishing/src/", "publishing/public/", "publishing/astro.config.mjs",
  "publishing/postcss.config.mjs", "publishing/package.json", "publishing/tsconfig.json",
  "lib/publishing/", "content/publishing-projects.ts", "content/projects.ts",
  "content/publications.ts", "content/types.ts",
  // Shared modules used by the draft preview and comment forms.
  "src/components/blog/Article.astro", "src/components/blog/BlogShell.astro",
  "src/components/blog/BlogBackdrop.astro", "src/components/blog/Comments.astro",
  "src/components/blog/CommentForm.astro", "src/styles/blog.css", "src/styles/global.css",
  "lib/paths.ts", "lib/native/beams.ts", "lib/scene-layout.ts", "lib/scene-sprite.ts",
  "lib/scene-content.ts", "lib/scene-group.ts", "data/scene-layout.json",
  "data/scene-optimized.json", "data/scene-reference.json",
  "scripts/build-authoring.mjs", "scripts/ignore-studio-build.mjs",
  "package-lock.json", ".npmrc", "tsconfig.json", "tailwind.config.ts",
  "vercel.json", ".vercelignore",
]

const git = (...args) => execFileSync("git", args, { encoding: "utf8", timeout: 30000 })
function installConfig(ref) {
  const pkg = JSON.parse(git("show", ref + ":package.json"))
  // Changing e.g. test:discogs does not change the Studio install or build.
  pkg.scripts = Object.fromEntries(Object.entries(pkg.scripts || {}).filter(([name]) =>
    /^(preinstall|install|postinstall|prepublish|preprepare|prepare|postprepare)$/.test(name)))
  return pkg
}

function needsBuild() {
  const branch = process.env.VERCEL_GIT_COMMIT_REF
  if (branch && branch !== "main") return false
  const base = process.env.VERCEL_GIT_PREVIOUS_SHA
  if (!base || !/^[a-f0-9]{40}$/i.test(base)) return true

  // Compare the entire push with the last successful build, even after many skipped pushes.
  try {
    git("cat-file", "-e", base + "^{commit}")
  } catch {
    git("fetch", "--no-tags", "--depth=1", "--filter=blob:none",
      "https://github.com/edengloria/dong-ha_page.git", base)
  }
  const paths = git("diff", "--no-renames", "--name-only", "-z", base, "HEAD", "--", ...inputs, "package.json")
    .split("\0").filter(Boolean)
  if (paths.some(path => path !== "package.json")) return true
  return paths.length > 0 && !isDeepStrictEqual(installConfig(base), installConfig("HEAD"))
}

try {
  const build = needsBuild()
  console.log(build ? "Build Studio and publishing" : "Skip unchanged Studio and publishing")
  process.exitCode = build ? 1 : 0
} catch {
  console.warn("Could not compare Studio inputs. Continuing the build.")
  process.exitCode = 1
}
