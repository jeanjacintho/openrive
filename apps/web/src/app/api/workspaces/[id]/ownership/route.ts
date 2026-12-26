import { getOrganizationMemberRole, transferOrganizationOwnership } from '@openrive/db';
import { canDeleteWorkspace } from '@openrive/shared';
import { z } from 'zod';
import { body, fail, handler, json } from '@/lib/server/route';
import { requireIdAndUser } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

const transferSchema = z.object({ userId: z.string().min(1).max(100) });

/** Transfers ownership atomically; only the active workspace owner can do it. */
export const POST = handler(async (request: Request, ctx: RouteContext<'/api/workspaces/[id]/ownership'>) => {
  const { id, user, error } = await requireIdAndUser(ctx);
  if (error) return error;
  const role = await getOrganizationMemberRole(id, user.id);
  if (!canDeleteWorkspace(role) || user.activeOrganizationId !== id) {
    return fail('Only the active workspace owner can transfer ownership', 403);
  }
  const parsed = await body(request, transferSchema);
  if (parsed.error) return parsed.error;
  const transferred = await transferOrganizationOwnership(id, user.id, parsed.data.userId);
  return transferred ? json({ ok: true }) : fail('Choose another existing workspace member', 400);
});
