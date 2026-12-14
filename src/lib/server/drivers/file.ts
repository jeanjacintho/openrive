// Filesystem driver: data/users.json and data/projects/<id>/{meta.json,doc.json,file.riv}
import { promises as fs } from 'fs';
import path from 'path';
import { nanoid } from 'nanoid';
import type { ProjectMeta, User } from '../../types';
import type { StorageDriver } from './types';

export function fileDriver(dataDir: () => string): StorageDriver {
  const usersFile = () => path.join(dataDir(), 'users.json');
  const projectsDir = () => path.join(dataDir(), 'projects');
  const projectDir = (id: string) => path.join(projectsDir(), id);

  const ensureDirs = () => fs.mkdir(projectsDir(), { recursive: true });

  async function readJson<T>(file: string, fallback: T): Promise<T> {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8')) as T;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
      throw e;
    }
  }

  // Serializes writes per project so a conditional update checks and writes atomically.
  const locks = new Map<string, Promise<void>>();
  async function withProjectLock<T>(id: string, fn: () => Promise<T>): Promise<T> {
    const prev = locks.get(id) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((resolve) => (release = resolve));
    const chained = prev.then(() => next);
    locks.set(id, chained);
    await prev;
    try {
      return await fn();
    } finally {
      release();
      if (locks.get(id) === chained) locks.delete(id);
    }
  }

  async function writeAtomic(file: string, data: string | Uint8Array) {
    const tmp = `${file}.${nanoid(6)}.tmp`;
    await fs.writeFile(tmp, data);
    await fs.rename(tmp, file);
  }

  return {
    name: 'file',
    async readUsers() {
      await ensureDirs();
      return readJson<User[]>(usersFile(), []);
    },
    async writeUsers(users) {
      await ensureDirs();
      await writeAtomic(usersFile(), JSON.stringify(users, null, 2));
    },
    async listMetas() {
      await ensureDirs();
      const entries = await fs.readdir(projectsDir(), { withFileTypes: true });
      const metas = await Promise.all(
        entries
          .filter((e) => e.isDirectory())
          .map(async (e) => {
            const file = path.join(projectsDir(), e.name, 'meta.json');
            try {
              return await readJson<ProjectMeta | null>(file, null);
            } catch (err) {
              console.error(`Skipping unreadable project metadata ${file}:`, err);
              return null;
            }
          }),
      );
      return metas.filter((m): m is ProjectMeta => !!m);
    },
    readMeta: (id) => readJson<ProjectMeta | null>(path.join(projectDir(id), 'meta.json'), null),
    async readDoc(id) {
      try {
        return await fs.readFile(path.join(projectDir(id), 'doc.json'), 'utf8');
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw e;
      }
    },
    async readRiv(id) {
      try {
        return new Uint8Array(await fs.readFile(path.join(projectDir(id), 'file.riv')));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw e;
      }
    },
    async writeProject(meta, { doc, riv }, opts) {
      return withProjectLock(meta.id, async () => {
        const dir = projectDir(meta.id);
        if (opts?.expectedUpdatedAt !== undefined) {
          const current = await readJson<ProjectMeta | null>(path.join(dir, 'meta.json'), null);
          if (!current || current.updatedAt !== opts.expectedUpdatedAt) return false;
        }
        await fs.mkdir(dir, { recursive: true });
        if (doc !== undefined) await writeAtomic(path.join(dir, 'doc.json'), doc);
        if (riv !== undefined) await writeAtomic(path.join(dir, 'file.riv'), riv);
        // meta last: a folder without meta.json is not listed
        await writeAtomic(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
        return true;
      });
    },
    async deleteProject(id) {
      await fs.rm(projectDir(id), { recursive: true, force: true });
    },
    async claimFirstRun() {
      await ensureDirs();
      try {
        await fs.writeFile(path.join(dataDir(), '.seeded'), new Date().toISOString(), { flag: 'wx' });
      } catch {
        return false;
      }
      return (await fs.readdir(projectsDir())).length === 0;
    },
  };
}
