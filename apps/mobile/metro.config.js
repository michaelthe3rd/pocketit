const { getDefaultConfig } = require("expo/metro-config")
const path = require("path")

// Must be set before getDefaultConfig so Babel's inline-env transform sees it
process.env.EXPO_ROUTER_APP_ROOT = path.resolve(__dirname, "app")

const config = getDefaultConfig(__dirname)

// Explicitly pin projectRoot to this app's directory.
// Without this, Expo CLI can detect the monorepo root as projectRoot,
// causing Metro to look for index.js at the repo root instead of using
// the "main" field from apps/mobile/package.json.
config.projectRoot = __dirname

// Monorepo: watch the root node_modules + packages
const monorepoRoot = path.resolve(__dirname, "../..")
config.watchFolders = [...(config.watchFolders || []), monorepoRoot]

// Explicitly tell Metro where to find node_modules in the monorepo.
// Without this, Metro may fail to resolve packages from the root in Turborepo setups.
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
]

// Force packages to resolve from a single location to prevent duplicate instances.
// react must point to apps/mobile/node_modules/react (19.1.0) — the monorepo root has
// react@19.2.4 (from the web app) which mismatches react-native-renderer@19.1.0.
// react-dom: @clerk/clerk-react imports react-dom (web API); alias to react-native-web
// which provides a compatible shim so the import resolves without crashing on device.
config.resolver.extraNodeModules = {
  "react-native": path.resolve(monorepoRoot, "node_modules/react-native"),
  "react-native-safe-area-context": path.resolve(monorepoRoot, "node_modules/react-native-safe-area-context"),
  "react-dom": path.resolve(__dirname, "node_modules/react-native-web"),
}

module.exports = config
