// Imports the file storage used before OpenRive moved to Drizzle/PostgreSQL:
//   data/users.json and data/projects/<id>/{meta.json,doc.json,file.riv}
// Nothing is deleted: the folder stays as a backup.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { isAdministratorRole, projectMetaSchema, userSchema } from '@openrive/shared';
import { sql } from 'drizzle-orm';
import { dataDir } from '@openrive/shared/env';
import { db } from './client';
import { listUsers } from './repository';
import { projects, users } from './schema';

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8')) as T;
  } catch {
    return null;
  }
}

export async function legacyDataDir(dir = dataDir()) {
  const resolved = path.resolve(dir);
  const projectsDir = path.join(resolved, 'projects');
  try {
    await fs.access(projectsDir);
    return { root: resolved, projectsDir };
  } catch {
    return null;
  }
}

/** Copies a legacy data folder into the database. Existing ids are left alone. */
export async function importLegacyDataDir(dir?: string, log: (msg: string) => void = () => {}) {
  const found = await legacyDataDir(dir);
  if (!found) return { users: 0, projects: 0 };
  const conn = await db();

  const legacyUsers = (await readJson<unknown[]>(path.join(found.root, 'users.json'))) ?? [];
  let userCount = 0;
  for (const [position, raw] of legacyUsers.entries()) {
    const parsed = userSchema.safeParse(raw);
    if (!parsed.success) continue;
    await conn
      .insert(users)
      .values({ ...parsed.data, createdAt: new Date(parsed.data.createdAt), position })
      .onConflictDoNothing();
    userCount++;
  }

  let projectCount = 0;
  const entries = await fs.readdir(/* turbopackIgnore: true */ found.projectsDir, { withFileTypes: true }).catch(() => []);
  const dirEntries = entries.filter((entry) => entry.isDirectory());
  if (dirEntries.length > 0) {
    const knownUsers = await listUsers();
    const validUserIds = new Set(knownUsers.map((u) => u.id));
    const fallbackOwnerId = (knownUsers.find((u) => isAdministratorRole(u.role)) ?? knownUsers[0])?.id;
    if (fallbackOwnerId) {
      for (const entry of dirEntries) {
        const dirPath = path.join(found.projectsDir, entry.name);
        const meta = projectMetaSchema.safeParse(await readJson(path.join(dirPath, 'meta.json')));
        if (!meta.success) continue;
        const doc = await fs.readFile(path.join(dirPath, 'doc.json'), 'utf8').catch(() => null);
        const riv = await fs.readFile(path.join(dirPath, 'file.riv')).catch(() => null);
        const ownerId = validUserIds.has(meta.data.ownerId) ? meta.data.ownerId : fallbackOwnerId;
        const sharedWith = meta.data.sharedWith?.filter((uid) => validUserIds.has(uid) && uid !== ownerId);
        await conn
          .insert(projects)
          .values({
            ...meta.data,
            ownerId,
            thumbnail: meta.data.thumbnail ?? null,
            artboards: meta.data.artboards ?? null,
            animations: meta.data.animations ?? null,
            stateMachines: meta.data.stateMachines ?? null,
            sharedWith: sharedWith?.length ? sharedWith : null,
            doc,
            riv: riv ? new Uint8Array(riv) : null,
          })
          .onConflictDoNothing();
        projectCount++;
        log(`project: ${meta.data.name} (${meta.data.id})`);
      }
    }
  }
  if (userCount || projectCount) log(`imported ${userCount} users and ${projectCount} projects from ${found.root}`);
  return { users: userCount, projects: projectCount };
}

function rowsOf<T>(result: unknown): T[] {
  const r = result as { rows?: T[] } | T[];
  return Array.isArray(r) ? r : (r.rows ?? []);
}

/**
 * Imports the pre-Drizzle PostgreSQL tables (`openrive_users`, `openrive_projects`)
 * into the new schema. Existing ids are left alone, so it is safe to retry.
 */
export async function importLegacyPostgres() {
  const conn = await db();
  const [tables] = rowsOf<{ users: string | null; projects: string | null }>(
    await conn.execute(
      sql`select to_regclass('openrive_users')::text as users, to_regclass('openrive_projects')::text as projects`,
    ),
  );
  let userCount = 0;
  let projectCount = 0;
  // the old table may be empty after a migration deleted every project; still don't resurrect data/
  const hadProjects = Boolean(tables?.projects);
  if (tables?.users) {
    const rows = rowsOf<{ id: string }>(
      await conn.execute(sql`
        INSERT INTO users (id, name, color, role, created_at, position)
        SELECT id,
          COALESCE(data->>'name', 'User'),
          COALESCE(data->>'color', '#7c5cff'),
          CASE WHEN data->>'role' IN ('admin', 'editor', 'viewer') THEN data->>'role' ELSE 'editor' END,
          COALESCE((data->>'createdAt')::bigint, 0),
          position
        FROM openrive_users
        ON CONFLICT (id) DO NOTHING
        RETURNING id
      `),
    );
    userCount = rows.length;
  }
  if (tables?.projects) {
    const rows = rowsOf<{ id: string }>(
      await conn.execute(sql`
        INSERT INTO projects (id, name, owner_id, created_at, updated_at, thumbnail, artboards, animations, state_machines, shared_with, doc, riv)
        SELECT id,
          COALESCE(meta->>'name', 'Untitled'),
          COALESCE(meta->>'ownerId', ''),
          COALESCE((meta->>'createdAt')::bigint, 0),
          COALESCE(updated_at, (meta->>'updatedAt')::bigint, 0),
          meta->>'thumbnail',
          (meta->>'artboards')::integer,
          (meta->>'animations')::integer,
          (meta->>'stateMachines')::integer,
          CASE WHEN meta ? 'sharedWith' THEN meta->'sharedWith' ELSE NULL END,
          doc,
          riv
        FROM openrive_projects
        ON CONFLICT (id) DO NOTHING
        RETURNING id
      `),
    );
    projectCount = rows.length;
  }
  if (userCount || projectCount) console.log(`Imported ${userCount} users and ${projectCount} projects from the legacy PostgreSQL tables`);
  return { users: userCount, projects: projectCount, hadProjects };
}
