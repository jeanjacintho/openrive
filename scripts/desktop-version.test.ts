import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ELECTROBUN_VERSION_PATTERN, PACKAGE_VERSION_PATTERN, stampVersion } from './desktop-version';

const configPattern = ELECTROBUN_VERSION_PATTERN;
const packagePattern = PACKAGE_VERSION_PATTERN;

const config = "app: {\r\n  version: '0.0.1',\r\n}";
if (stampVersion(config, configPattern, '0.1.0', 'electrobun.config.ts') !== "app: {\r\n  version: '0.1.0',\r\n}") {
  throw new Error('Electrobun version stamping must preserve CRLF line endings.');
}

const packageJson = '{\n  "version": "0.0.1"\n}\n';
const stampedPackage = stampVersion(packageJson, packagePattern, '0.1.0', 'package.json');
if (stampVersion(stampedPackage, packagePattern, '0.1.0', 'package.json') !== stampedPackage) {
  throw new Error('Version stamping must be safe to repeat for an already stamped version.');
}

let missingFieldRejected = false;
try {
  stampVersion('export default {}', configPattern, '0.1.0', 'invalid.ts');
} catch {
  missingFieldRejected = true;
}
if (!missingFieldRejected) throw new Error('Version stamping must fail when a version field is missing.');

const root = path.join(import.meta.dir, '..');
const realConfig = readFileSync(path.join(root, 'apps/desktop/electrobun.config.ts'), 'utf8');
if (!stampVersion(realConfig, configPattern, '9.9.9', 'electrobun.config.ts').includes("version: '9.9.9'")) {
  throw new Error('Electrobun config pattern must stamp the real configuration version field.');
}
const realPackage = readFileSync(path.join(root, 'package.json'), 'utf8');
if (!stampVersion(realPackage, packagePattern, '9.9.9', 'package.json').includes('"version": "9.9.9"')) {
  throw new Error('Package pattern must stamp the real package.json root version field.');
}
console.log('Desktop version stamping tests passed');
