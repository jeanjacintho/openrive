import { deleteOrganization } from '@openrive/db';
import { z } from 'zod';
import { cloudEdition, removeProjectRiv } from '@/lib/server/project-storage';
import { requireIdAndUser } from '@/lib/server/auth';
import { body, fail, handler, json } from '@/lib/server/route';

export const dynamic = 'force-dynamic';

const deleteSchema = z.object({ confirmation: z.string().trim().min(1).max(80) }).strict();

/** Permanently deletes an owned workspace and its projects; personal files are never affected. */
export const DELETE = handler(async (request: Request, ctx: RouteContext<'/api/workspaces/[id]'>) => {
  const { id, user, error } = await requireIdAndUser(ctx);
  if (error) return error;
  const parsed = await body(request, deleteSchema);
  if (parsed.error) return parsed.error;

  const result = await deleteOrganization(id, user.id, parsed.data.confirmation);
  if (result.status === 'forbidden') return fail('Only the current workspace owner can delete this workspace', 403);
  if (result.status === 'missing') return fail('Workspace not found', 404);
  if (result.status === 'name-mismatch') return fail('Workspace name changed. Refresh and confirm the current name.', 409);

  if (cloudEdition()) {
    const removals = await Promise.allSettled(result.storageKeys.map(removeProjectRiv));
    for (const removal of removals) {
      if (removal.status === 'rejected') console.error('Could not remove a workspace object', removal.reason);
    }
  }
  return json({ ok: true });
});
