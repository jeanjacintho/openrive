import { ConflictError, deleteProject, getProject, getProjectMeta, listUsers, updateProject } from '@openrive/db';
import { updateProjectSchema } from '@openrive/shared';
import { fromBase64 } from '@openrive/shared/serialize';
import { body, fail, handler, json, notFound, MAX_PROJECT_JSON_BODY_BYTES } from '@/lib/server/route';
import { canSeeProject, canTransferProject, requireEdit, requireProjectManager, requireIdAndUser } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export const GET = handler(async (request: Request, ctx: RouteContext<'/api/projects/[id]'>) => {
  const { id, user, error } = await requireIdAndUser(ctx);
  if (error) return error;
  const project = await getProject(id);
  if (!project) return notFound();
  if (!canSeeProject(user, project.meta)) return notFound();
  // lightweight poll used by the editor to detect changes made by other tools
  if (new URL(request.url).searchParams.has('meta')) return json(project.meta);
  // the document is stored as JSON text: send it through without re-parsing
  return new Response(`{"meta":${JSON.stringify(project.meta)},"doc":${project.doc ?? 'null'}}`, {
    headers: { 'content-type': 'application/json' },
  });
});

export const PUT = handler(async (request: Request, ctx: RouteContext<'/api/projects/[id]'>) => {
  const { id, user, error } = await requireIdAndUser(ctx);
  if (error) return error;
  const existing = await getProjectMeta(id);
  if (!existing) return notFound();
  const denied = requireEdit(user, existing);
  if (denied) return denied;
  const parsed = await body(request, updateProjectSchema, MAX_PROJECT_JSON_BODY_BYTES);
  if (parsed.error) return parsed.error;
  const { riv, ownerId, sharedWith, expectedUpdatedAt, ...patch } = parsed.data;
  if (existing.organizationId && (ownerId !== undefined || sharedWith !== undefined)) {
    return fail('Manage workspace access from Workspace settings; workspace projects cannot be shared outside their workspace', 400);
  }
  if (ownerId !== undefined || sharedWith !== undefined) {
    if (ownerId !== undefined && !canTransferProject(user)) return fail('Only an administrator may transfer ownership', 403);
    const managed = requireProjectManager(user, existing);
    if (managed) return managed;
    const users = await listUsers();
    const allowed = new Set(users.map((user) => user.id));
    if (ownerId !== undefined && !allowed.has(ownerId)) return fail('Ownership transfer targets an unknown user', 400);
    if (sharedWith?.some((userId) => !allowed.has(userId))) return fail('Sharing includes an unknown user', 400);
  }
  const accessPatch = {
    ...(ownerId !== undefined ? { ownerId } : {}),
    ...(sharedWith !== undefined ? { sharedWith: [...new Set(sharedWith)] } : {}),
  };
  let meta: Awaited<ReturnType<typeof updateProject>>;
  try {
    meta = await updateProject(
      id,
      {
        ...patch,
        ...(riv ? { riv: fromBase64(riv) } : {}),
        ...accessPatch,
      },
      { expectedUpdatedAt },
    );
  } catch (e) {
    if (e instanceof ConflictError) return json({ error: 'Conflict', meta: e.meta }, 409);
    throw e;
  }
  if (!meta) return notFound();
  return json(meta);
});

export const DELETE = handler(async (_request: Request, ctx: RouteContext<'/api/projects/[id]'>) => {
  const { id, user, error } = await requireIdAndUser(ctx);
  if (error) return error;
  const existing = await getProjectMeta(id);
  if (!existing) return notFound();
  const denied = requireProjectManager(user, existing);
  if (denied) return denied;
  const deleted = await deleteProject(id, { expectedUpdatedAt: existing.updatedAt });
  if (!deleted) return fail('Project changed while it was being deleted; reload and try again', 409);
  return json({ ok: true });
});
