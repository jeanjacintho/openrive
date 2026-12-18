// Finds the Rive runtime files the editor is rendering with, so the bundle
// export can ship the same build. Which version is active is written to
// public/rive/runtime.json by scripts/copy-wasm.ts.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { BundleFile } from '@openrive/rive/bundle';

export interface RuntimeInfo {
  source: 'npm';
  version: string;
  /** URL path the files are served under */
  base: string;
}

const RUNTIME_FILES = ['canvas_advanced.mjs', 'rive.wasm'];
const FALLBACK_VERSION = '2.42.2';

/**
 * Reads a file from public/rive, whether the server runs from apps/web or from
 * the repo root. Both roots are spelled out so the bundler can see them and does
 * not trace the whole project.
 */
async function readRuntimeFile(file: string): Promise<Uint8Array | null> {
  try {
    return new Uint8Array(await readFile(path.join(process.cwd(), 'public', 'rive', file)));
  } catch {
    /* not running from apps/web */
  }
  try {
    return new Uint8Array(await readFile(path.join(process.cwd(), 'apps', 'web', 'public', 'rive', file)));
  } catch {
    return null;
  }
}

/** Which runtime build the editor loads. */
export async function runtimeInfo(): Promise<RuntimeInfo> {
  const raw = await readRuntimeFile('runtime.json');
  if (raw) {
    try {
      const info = JSON.parse(new TextDecoder().decode(raw)) as Partial<RuntimeInfo>;
      return { source: 'npm', version: info.version || FALLBACK_VERSION, base: '/rive/' };
    } catch {
      /* fall through to the default */
    }
  }
  return { source: 'npm', version: FALLBACK_VERSION, base: '/rive/' };
}

/** The runtime files to put in an offline bundle, read from public/rive. */
export async function runtimeFiles(): Promise<BundleFile[]> {
  const out: BundleFile[] = [];
  for (const name of RUNTIME_FILES) {
    const data = await readRuntimeFile(name);
    if (!data) throw new Error(`Could not read the Rive runtime file ${name}. Run "bun install" and try again.`);
    out.push({ name, data });
  }
  return out;
}
