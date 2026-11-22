import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const mobileRoot = path.dirname(scriptDir);
const repoRoot = path.resolve(mobileRoot, "../..");
const androidRoot = path.join(mobileRoot, "android");
const outputRoot = path.join(mobileRoot, "dist-apk");
const isWindows = process.platform === "win32";
const shadowMarker = "RESTAURANT_POS_APK_SHADOW";
const skippedDirs = new Set([
  ".cache",
  ".cxx",
  ".expo",
  ".git",
  ".gradle",
  ".next",
  ".yarn",
  "build",
  "coverage",
  "dist",
  "dist-apk",
  "dist-installers",
]);

function fail(message) {
  console.error(`[mobile] ${message}`);
  process.exit(1);
}

function nodeOptionsWithSymlinks() {
  const options = new Set((process.env.NODE_OPTIONS ?? "").split(/\s+/).filter(Boolean));
  options.add("--preserve-symlinks");
  options.add("--preserve-symlinks-main");
  return [...options].join(" ");
}

function linkTree(source, destination, insideDependencies = false) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const isDependencyRoot = entry.name === "node_modules";
    const keepAll = insideDependencies || isDependencyRoot;
    // `build` and `dist` are published entry points inside node_modules, so only prune them
    // outside dependency trees. Generated CMake state is never safe to reuse across paths.
    if (entry.isDirectory() && (entry.name === ".cxx" || (!keepAll && skippedDirs.has(entry.name)))) {
      continue;
    }
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isSymbolicLink()) {
      try {
        fs.symlinkSync(fs.readlinkSync(sourcePath), destinationPath);
      } catch {
        fs.cpSync(sourcePath, destinationPath, { recursive: true, force: true });
      }
    } else if (entry.isDirectory()) {
      linkTree(sourcePath, destinationPath, keepAll);
    } else {
      try {
        fs.linkSync(sourcePath, destinationPath);
      } catch {
        fs.copyFileSync(sourcePath, destinationPath);
      }
    }
  }
}

function createShadowBuildRoot() {
  if (!isWindows || process.env[shadowMarker] || scriptDir.length < 90) return null;
  const volumeRoot = path.parse(repoRoot).root;
  const candidates = [..."abcdefghijklmnopqrstuvwxyz"].map((name) => path.join(volumeRoot, name));
  for (const candidate of candidates) {
    const sentinel = path.join(candidate, ".restaurant-pos-apk-shadow");
    if (fs.existsSync(candidate) && !fs.existsSync(sentinel)) continue;
    fs.rmSync(candidate, { recursive: true, force: true, maxRetries: 3 });
    linkTree(repoRoot, candidate);
    fs.writeFileSync(sentinel, repoRoot);
    return candidate;
  }
  return null;
}

function configureShortCMakeStaging() {
  if (!process.env[shadowMarker]) return;
  const buildGradle = path.join(androidRoot, "app", "build.gradle");
  const source = fs.readFileSync(buildGradle, "utf8");
  const marker = "RESTAURANT_POS_APK_SHORT_CMAKE_STAGING";
  if (source.includes(marker)) return;

  // The generated Android project is git-ignored, so a fresh prebuild creates a build.gradle
  // without the short-path override. Apply it every time the shadow build is active.
  const anchor = "    androidResources {\n        ignoreAssetsPattern '!.svn:!.git:!.ds_store:!*.scc:!CVS:!thumbs.db:!picasa.ini:!*~'\n    }\n}\n";
  if (!source.includes(anchor)) {
    fail("Could not configure the short CMake staging directory in android/app/build.gradle.");
  }
  const replacement = [
    "    androidResources {",
    "        ignoreAssetsPattern '!.svn:!.git:!.ds_store:!*.scc:!CVS:!thumbs.db:!picasa.ini:!*~'",
    "    }",
    "",
    `    // ${marker}`,
    "    // Keep generated CMake files in the short shadow root; the default <module>/.cxx path",
    "    // plus React Native's flattened object paths exceeds the classic Windows path limit.",
    "    externalNativeBuild {",
    "        cmake {",
    `            def shortStagingDirectory = System.getenv('${shadowMarker}')`,
    "            if (shortStagingDirectory) {",
    "                buildStagingDirectory shortStagingDirectory",
    "            }",
    "        }",
    "    }",
    "}",
    "",
  ].join("\n");
  fs.writeFileSync(buildGradle, source.replace(anchor, replacement));
}

function apkFileName() {
  const manifest = JSON.parse(fs.readFileSync(path.join(mobileRoot, "package.json"), "utf8"));
  return `Restaurant-POS-${manifest.version}.apk`;
}

/** Make the signed APK available to the POS web app at /downloads/restaurant-pos.apk. */
function publishApkToWeb(source) {
  const webDownloadsRoot = path.join(repoRoot, "apps", "web", "public", "downloads");
  fs.mkdirSync(webDownloadsRoot, { recursive: true });
  const destination = path.join(webDownloadsRoot, "restaurant-pos.apk");
  fs.copyFileSync(source, destination);
  console.log(`[mobile] APK published for web download: ${destination}`);
}

const shadowRoot = createShadowBuildRoot();
if (shadowRoot) {
  console.log(`[mobile] Re-running from short build path: ${shadowRoot}`);
  let status = 1;
  try {
    const child = spawnSync(process.execPath, [path.join(shadowRoot, "apps", "mobile", "scripts", "build-apk.mjs")], {
      cwd: path.join(shadowRoot, "apps", "mobile"),
      env: {
        ...process.env,
        [shadowMarker]: shadowRoot,
        NODE_OPTIONS: nodeOptionsWithSymlinks(),
      },
      stdio: "inherit",
    });
    if (child.error) throw child.error;
    status = child.status ?? 1;
    if (status === 0) {
      const name = apkFileName();
      const builtApk = path.join(shadowRoot, "apps", "mobile", "dist-apk", name);
      if (!fs.existsSync(builtApk)) throw new Error(`Expected APK was not produced at ${builtApk}.`);
      fs.mkdirSync(outputRoot, { recursive: true });
      const destination = path.join(outputRoot, name);
      fs.copyFileSync(builtApk, destination);
      console.log(`[mobile] APK ready: ${destination}`);
      publishApkToWeb(builtApk);
    }
  } finally {
    try {
      fs.rmSync(shadowRoot, { recursive: true, force: true, maxRetries: 3 });
    } catch {
      // Best effort only: a leftover shadow tree does not affect the produced APK.
    }
  }
  process.exit(status);
}

if (!fs.existsSync(path.join(androidRoot, "gradlew.bat"))) {
  fail("Native Android project is missing. Run `expo prebuild --platform android` first.");
}

const androidHome = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
if (!androidHome) fail("Set ANDROID_HOME to your Android SDK root.");

let javaHome = process.env.JAVA_HOME;
if (!javaHome && fs.existsSync(androidHome)) {
  const candidates = fs
    .readdirSync(androidHome, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^jdk-/i.test(entry.name))
    .map((entry) => path.join(androidHome, entry.name))
    .sort()
    .reverse();
  javaHome = candidates[0];
}
if (!javaHome) fail("No JDK found under ANDROID_HOME and JAVA_HOME is not set.");

const env = {
  ...process.env,
  ANDROID_HOME: androidHome,
  ANDROID_SDK_ROOT: androidHome,
  JAVA_HOME: javaHome,
  NODE_OPTIONS: nodeOptionsWithSymlinks(),
  PATH: [
    path.join(javaHome, "bin"),
    path.join(androidHome, "platform-tools"),
    process.env.PATH ?? "",
  ].join(path.delimiter),
};

configureShortCMakeStaging();

const gradlew = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
const build = spawnSync(gradlew, ["assembleRelease", "--no-daemon"], {
  cwd: androidRoot,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});
if (build.error) throw build.error;
if (build.status !== 0) fail(`Gradle assembleRelease failed with exit code ${build.status}.`);

const source = path.join(androidRoot, "app", "build", "outputs", "apk", "release", "app-release.apk");
if (!fs.existsSync(source)) fail(`Expected APK was not produced at ${source}.`);

const manifest = JSON.parse(fs.readFileSync(path.join(mobileRoot, "package.json"), "utf8"));
fs.mkdirSync(outputRoot, { recursive: true });
const destination = path.join(outputRoot, `Restaurant-POS-${manifest.version}.apk`);
fs.copyFileSync(source, destination);
publishApkToWeb(source);

console.log(`[mobile] APK ready: ${destination}`);
