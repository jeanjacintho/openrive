export const ELECTROBUN_VERSION_PATTERN = /^(\s*version:\s*)(')[^']*\2/m;
export const PACKAGE_VERSION_PATTERN = /^(\s*"version":\s*)(")[^"]*\2/m;

/** Replace the first version field while allowing both LF and CRLF source files. */
export function stampVersion(
  source: string,
  pattern: RegExp,
  version: string,
  file: string,
): string {
  const match = pattern.exec(source);
  if (!match) throw new Error(`Could not find a version field in ${file}`);
  const quote = match[2]!;
  return source.slice(0, match.index) + match[1]! + quote + version + quote + source.slice(match.index + match[0].length);
}
