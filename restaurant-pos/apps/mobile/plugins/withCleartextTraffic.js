const { withAndroidManifest } = require("@expo/config-plugins");

/**
 * Expo's `android.usesCleartextTraffic` config did not survive SDK 58 prebuilds
 * for this project, which left the release manifest unable to reach the LAN API
 * over http://. Apply it as a mod so every prebuild produces a reachable client.
 */
module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application?.[0];
    if (!application) {
      throw new Error("withCleartextTraffic: Android manifest has no <application> element.");
    }
    application.$ = application.$ || {};
    application.$["android:usesCleartextTraffic"] = "true";
    return modConfig;
  });
};
