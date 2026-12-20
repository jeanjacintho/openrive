// Electrobun `scripts.postWrap` hook: seals the macOS .app that is installed from the DMG.
//
// Without it only Contents/MacOS/launcher is signed (ad-hoc, by the linker). The bundle's Info.plist and
// Resources are then not covered, `codesign --verify` fails, and Gatekeeper reports the app as damaged with no
// "Open Anyway" button. Sealing the whole bundle ad-hoc makes the signature valid, so macOS shows the normal
// "unidentified developer" prompt instead (see docs/signing.md).
//
// postWrap runs after the .app is wrapped and before the DMG is made from it. It is deliberately not also a postBuild
// hook: the app inside the update archive gets its Resources/version.json rewritten after postBuild, which would
// invalidate a seal made earlier (a seal that later breaks is worse than none). That app is installed by the updater
// itself, never downloaded by a browser, so macOS does not quarantine it or run Gatekeeper on it.
//
// OPENRIVE_MAC_SIGNING selects the mode (set by electrobun.config.ts and the build environment):
//   adhoc (default)  seal the bundles with an ad-hoc signature
//   developer-id     Electrobun signs and notarizes with the Developer ID certificate, nothing to do here
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

if (process.platform !== 'darwin') process.exit(0);

if (process.env.OPENRIVE_MAC_SIGNING === 'developer-id') {
  console.log('sign-macos: Developer ID signing is handled by Electrobun, skipping the ad-hoc seal');
  process.exit(0);
}

// postWrap receives the .app bundle that is about to be wrapped into the DMG.
const bundlePath = process.env.ELECTROBUN_WRAPPER_BUNDLE_PATH;
if (!bundlePath || !existsSync(bundlePath)) {
  console.error('sign-macos: ELECTROBUN_WRAPPER_BUNDLE_PATH is missing or does not point to an existing .app bundle');
  process.exit(1);
}
const bundle = path.resolve(bundlePath);

const run = (args: string[]) => {
  const result = spawnSync('codesign', args, { encoding: 'utf8' });
  if (result.stdout) console.log(result.stdout.trim());
  if (result.stderr) console.log(result.stderr.trim());
  return result.status === 0;
};

console.log(`sign-macos: sealing ${bundle} with an ad-hoc signature`);
if (!run(['--force', '--deep', '--timestamp=none', '--sign', '-', bundle])) process.exit(1);
if (!run(['--verify', '--deep', '--strict', '--verbose=2', bundle])) {
  console.error(`sign-macos: ${bundle} still fails codesign --verify`);
  process.exit(1);
}
console.log(`sign-macos: ${bundle} signature verified`);
