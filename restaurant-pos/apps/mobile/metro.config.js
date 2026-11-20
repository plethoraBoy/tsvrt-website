const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// The shared workspace packages publish their TypeScript sources and use `.js`
// specifiers for relative imports. Rewriting only those relative specifiers lets
// Metro load the real `.ts` files without changing any shared package.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const originModulePath = context.originModulePath ?? "";
  const isSharedPackageSource =
    /[\\/]@restaurant-pos[\\/]/.test(originModulePath) ||
    /[\\/]packages[\\/]/.test(originModulePath);

  if (
    isSharedPackageSource &&
    /^\.{1,2}\//.test(moduleName) &&
    moduleName.endsWith(".js")
  ) {
    return context.resolveRequest(context, moduleName.replace(/\.js$/, ".ts"), platform);
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: "./global.css" });
