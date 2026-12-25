import { spawnSync } from "node:child_process";

/**
 * Cross-platform wrapper so `@convex-dev/static-hosting` (which sets VITE_CONVEX_URL
 * for the target deployment) ALWAYS overrides NEXT_PUBLIC_CONVEX_URL during `next build`.
 */
const env = { ...process.env };
if (env.VITE_CONVEX_URL) {
  env.NEXT_PUBLIC_CONVEX_URL = env.VITE_CONVEX_URL;
  env.NEXT_PUBLIC_CONVEX_SITE_URL = env.VITE_CONVEX_URL.replace(
    /\.convex\.cloud\/?$/,
    ".convex.site",
  );
}

const isWin = process.platform === "win32";
const result = spawnSync(
  isWin ? "npx.cmd" : "npx",
  ["next", "build"],
  {
    stdio: "inherit",
    env,
    shell: isWin,
  },
);

process.exit(result.status ?? 1);
