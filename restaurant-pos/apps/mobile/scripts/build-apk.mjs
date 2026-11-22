import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const mobileRoot = path.dirname(scriptDir);
const repoRoot = path.resolve(mobileRoot, "../..");
const androidRoot = path.join(mobileRoot, "android");
const outputRoot = path.join(mobileRoot, "dist-apk");
const isWindows = process.platform === "win32";
const shadowMarker = "RESTAURANT_POS_APK_SHADOW";
const buildAab = process.argv.includes("--aab");
const gradleTask = buildAab ? "bundleRelease" : "assembleRelease";
const outputExtension = buildAab ? "aab" : "apk";
const requestedAbis = (process.env.MOBILE_APK_ARCHS ?? "armeabi-v7a,arm64-v8a,x86,x86_64")
  .split(",")
  .map((abi) => abi.trim())
  .filter(Boolean);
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

const SHADOW_SENTINEL = ".restaurant-pos-apk-shadow";
let activeShadowRoot = null;

/**
 * Create a short, uniquely-owned build tree inside the approved temp directory.
 * Never probe or delete drive-root candidates; a stale/misidentified sentinel
 * must not be allowed to remove unrelated files.
 */
function createShadowBuildRoot() {
  if (!isWindows || process.env[shadowMarker]) return null;
  const shadowRoot = fs.mkdtempSync(path.join(os.tmpdir(), "skyview-apk-"));
  fs.writeFileSync(path.join(shadowRoot, SHADOW_SENTINEL), repoRoot);
  linkTree(repoRoot, shadowRoot);
  activeShadowRoot = shadowRoot;
  return shadowRoot;
}

function removeShadowBuildRoot(shadowRoot) {
  if (!shadowRoot || shadowRoot !== activeShadowRoot) return;
  const sentinel = path.join(shadowRoot, SHADOW_SENTINEL);
  let owned = false;
  try {
    owned = fs.existsSync(sentinel) && fs.readFileSync(sentinel, "utf8") === repoRoot;
  } catch {
    owned = false;
  }
  if (!owned) {
    console.warn(`[mobile] Refusing to remove unowned shadow path: ${shadowRoot}`);
    return;
  }
  fs.rmSync(shadowRoot, { recursive: true, force: true, maxRetries: 3 });
  activeShadowRoot = null;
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

function artifactFileName() {
  const manifest = JSON.parse(fs.readFileSync(path.join(mobileRoot, "package.json"), "utf8"));
  return `Restaurant-POS-${manifest.version}.${outputExtension}`;
}

/** Apply size/safety settings to the generated, git-ignored Gradle project on every build. */
function configureReleaseBuildProperties() {
  const propertiesPath = path.join(androidRoot, "gradle.properties");
  if (!fs.existsSync(propertiesPath)) fail(`Missing generated file: ${propertiesPath}`);
  const source = fs.readFileSync(propertiesPath, "utf8");
  const lines = source.split(/\r?\n/);
  const settings = new Map([
    ["hermesEnabled", "true"],
    ["reactNativeArchitectures", requestedAbis.join(",")],
    ["android.enableMinifyInReleaseBuilds", "true"],
    ["android.enableShrinkResourcesInReleaseBuilds", "true"],
    ["android.enablePngCrunchInReleaseBuilds", "true"],
    ["android.enableBundleCompression", "false"],
    ["expo.useLegacyPackaging", "false"],
    ["expo.webp.animated", "false"],
  ]);

  for (const [name, value] of settings) {
    const pattern = new RegExp(`^\\s*(?:#\\s*)?${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*=`);
    const index = lines.findIndex((line) => pattern.test(line));
    const replacement = `${name}=${value}`;
    if (index === -1) lines.push(replacement);
    else lines[index] = replacement;
  }

  fs.writeFileSync(propertiesPath, `${lines.join("\n").replace(/\n+$/, "")}\n`);
}

function copyR8Mapping() {
  if (buildAab) return;
  const source = path.join(androidRoot, "app", "build", "outputs", "mapping", "release", "mapping.txt");
  if (!fs.existsSync(source)) {
    console.log("[mobile] R8 mapping.txt was not produced; skipping mapping copy.");
    return;
  }
  fs.mkdirSync(outputRoot, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(mobileRoot, "package.json"), "utf8"));
  const destination = path.join(outputRoot, `Restaurant-POS-${manifest.version}-mapping.txt`);
  fs.copyFileSync(source, destination);
  console.log(`[mobile] R8 mapping saved: ${destination}`);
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
      const name = artifactFileName();
      const builtArtifact = path.join(shadowRoot, "apps", "mobile", "dist-apk", name);
      if (!fs.existsSync(builtArtifact)) throw new Error(`Expected ${outputExtension} was not produced at ${builtArtifact}.`);
      fs.mkdirSync(outputRoot, { recursive: true });
      const destination = path.join(outputRoot, name);
      fs.copyFileSync(builtArtifact, destination);
      console.log(`[mobile] ${outputExtension.toUpperCase()} ready: ${destination}`);
      if (!buildAab) publishApkToWeb(builtArtifact);
      const mappingName = `Restaurant-POS-${JSON.parse(fs.readFileSync(path.join(mobileRoot, "package.json"), "utf8")).version}-mapping.txt`;
      const shadowMapping = path.join(shadowRoot, "apps", "mobile", "dist-apk", mappingName);
      if (!buildAab && fs.existsSync(shadowMapping)) {
        fs.copyFileSync(shadowMapping, path.join(outputRoot, mappingName));
      }
    }
  } finally {
    try {
      removeShadowBuildRoot(shadowRoot);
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
configureReleaseBuildProperties();
console.log(`[mobile] Release ABIs: ${requestedAbis.join(", ")}`);
console.log(`[mobile] Gradle task: ${gradleTask}`);

const gradlew = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
const build = spawnSync(gradlew, [gradleTask, "--no-daemon"], {
  cwd: androidRoot,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});
if (build.error) throw build.error;
if (build.status !== 0) fail(`Gradle ${gradleTask} failed with exit code ${build.status}.`);

const source = buildAab
  ? path.join(androidRoot, "app", "build", "outputs", "bundle", "release", "app-release.aab")
  : path.join(androidRoot, "app", "build", "outputs", "apk", "release", "app-release.apk");
if (!fs.existsSync(source)) fail(`Expected ${outputExtension} was not produced at ${source}.`);

fs.mkdirSync(outputRoot, { recursive: true });
const destination = path.join(outputRoot, artifactFileName());
fs.copyFileSync(source, destination);
copyR8Mapping();
if (!buildAab) publishApkToWeb(source);

console.log(`[mobile] ${outputExtension.toUpperCase()} ready: ${destination}`);
