/** Keeps the interface on the scales in DESIGN.md: no loose sizes, corners or colors in class names. */
import { readFileSync } from 'node:fs';

const rules: Array<[RegExp, string]> = [
  [/^-?(?:text|rounded(?:-[a-z]+)?|leading)-\[/, 'use a text size or corner from the scale'],
  [/^-?(?:p|m|gap|space)[trblxyse]?(?:-[xy])?-(?:\[|2\.5$|3\.5$|5$|7$|9$|11$)/, 'use a spacing step from the scale'],
  [/^(?:min-|max-)?(?:h|w)-\[[\d.]+(?:px|rem)\]/, 'use a size step (1 = 4px)'],
  [/^(?:bg|text|border|outline|ring|fill|stroke)-\[#/, 'use a named color'],
  [/^rounded$|^rounded-(?:2xl|3xl|4xl)$/, 'use rounded-sm, md, lg, xl or full'],
  [/^text-(?:lg|[3-9]xl)$/, 'use a text size from the scale'],
];
// The preview page paints the backgrounds an animation is shown on.
const allowed = new Set(['bg-[#101010]', 'bg-[#f4f4f4]']);

/** Problems in one source file. Class names are the words inside its strings. */
export function check(source: string): string[] {
  const found: string[] = [];
  source.split('\n').forEach((line, index) => {
    if (!/["'`]/.test(line)) return;
    for (const word of line.split(/[\s"'`{}]+/)) {
      const name = word.replace(/^(?:[a-z-]+(?:\/[a-z-]+)?:)+/, '');
      const rule = allowed.has(name) ? undefined : rules.find(([pattern]) => pattern.test(name));
      if (rule) found.push(`${index + 1}: ${word} (${rule[1]})`);
    }
    for (const [, size] of line.matchAll(/<(?!Avatar|AppIcon)[A-Z]\w*[^>]*?\ssize=\{(\d+)\}/g)) {
      if (![12, 16, 20, 24].includes(Number(size))) found.push(`${index + 1}: icon size ${size} (use 12, 16, 20 or 24)`);
    }
  });
  return found;
}

for (const bad of ['p-[7px]', 'gap-2.5', 'text-[11px]', 'rounded', 'hover:bg-[#fff]', 'w-[230px]']) {
  if (!check(`className="${bad}"`).length) throw new Error(`The design check misses ${bad}`);
}

const files = ['apps/web', 'packages/ui'].flatMap((dir) => [...new Bun.Glob(`${dir}/src/**/*.tsx`).scanSync()]);
const problems = files.flatMap((file) => check(readFileSync(file, 'utf8')).map((problem) => `${file}:${problem}`));
if (!files.length) throw new Error('No interface files found: run this from the repository root');
if (/html[^{}]*\{[^}]*font-size/.test(readFileSync('apps/web/src/app/globals.css', 'utf8'))) problems.push('globals.css: a font size on html shrinks every token');
if (problems.length) throw new Error(`Outside the scales in DESIGN.md:\n${problems.join('\n')}`);

console.log(`design tests passed: ${files.length} files on the DESIGN.md scales`);
