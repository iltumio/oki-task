import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

// Find package.json relative to this file
const __dirname = dirname(fileURLToPath(import.meta.url));

function findPackageJson(): string {
  // In dist/, go up one level to find package.json
  // In src/, go up one level to find package.json
  let dir = __dirname;
  for (let i = 0; i < 3; i++) {
    const pkgPath = join(dir, "package.json");
    try {
      readFileSync(pkgPath);
      return pkgPath;
    } catch {
      dir = dirname(dir);
    }
  }
  throw new Error("Could not find package.json");
}

function loadVersion(): string {
  try {
    const pkgPath = findPackageJson();
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8"));
    return pkg.version || "0.0.0";
  } catch {
    return "0.0.0";
  }
}

export const VERSION = loadVersion();
