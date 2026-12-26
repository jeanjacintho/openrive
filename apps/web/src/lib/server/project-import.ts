import { createProject } from '@openrive/db';
import { docStats, exportRiv, importRiv } from '@openrive/rive/document';
import { MAX_RIV_BYTES } from '@openrive/shared';
import { stringifyDoc } from '@openrive/shared/serialize';

export class InvalidRivError extends Error {
  constructor(message = 'The file is not a valid .riv file') {
    super(message);
    this.name = 'InvalidRivError';
  }
}

/**
 * Imports bytes once on the server and commits the document and exported file
 * together. Keeping this transaction at the web boundary means browser,
 * self-hosted, and desktop imports all use the same storage path.
 */
export async function importProjectBytes(name: string, ownerId: string, bytes: Uint8Array, organizationId?: string) {
  if (!bytes.length) throw new InvalidRivError('The uploaded .riv file is empty');
  if (bytes.byteLength > MAX_RIV_BYTES) throw new InvalidRivError('The .riv file is larger than the 100 MB upload limit');
  let doc: ReturnType<typeof importRiv>;
  try {
    doc = importRiv(bytes);
  } catch {
    throw new InvalidRivError();
  }
  return createProject({
    name: name.trim().slice(0, 200) || 'Untitled',
    ownerId,
    organizationId,
    doc: stringifyDoc(doc),
    ...docStats(doc),
    riv: exportRiv(doc),
  });
}
