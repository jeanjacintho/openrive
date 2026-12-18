import { deleteAccount, getAccount, listAccounts, revokeUserSessions, updateAccount } from '@openrive/auth';
import { listProjects, updateProject } from '@openrive/db';
import { adminUpdateUserSchema } from '@openrive/shared';
import { requireAdmin } from '@/lib/server/auth';
import { body, fail, handler, json, notFound, routeId } from '@/lib/server/route';

export const dynamic = 'force-dynamic';

const activeAdmins = (accounts: { id: string; role: string; disabled: boolean }[]) =>
  accounts.filter((a) => a.role === 'admin' && !a.disabled);

export const PATCH = handler(async (request: Request, ctx: RouteContext<'/api/admin/users/[id]'>) => {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;
  const { id, error } = routeId((await ctx.params).id);
  if (error) return error;
  const parsed = await body(request, adminUpdateUserSchema);
  if (parsed.error) return parsed.error;

  const accounts = await listAccounts();
  const target = accounts.find((a) => a.id === id);
  if (!target) return notFound();
  const admins = activeAdmins(accounts);
  const targetIsActiveAdmin = target.role === 'admin' && !target.disabled;
  const losingLastAdmin =
    targetIsActiveAdmin &&
    admins.length === 1 &&
    (parsed.data.role === 'editor' || parsed.data.role === 'viewer' || parsed.data.disabled);
  if (losingLastAdmin) return fail('At least one administrator is required');

  try {
    const account = await updateAccount(id, {
      ...parsed.data,
      email: parsed.data.email === undefined ? undefined : parsed.data.email || null,
      password: parsed.data.password || undefined,
    });
    return account ? json(account) : notFound();
  } catch (e) {
    return fail((e as Error).message);
  }
});

export const DELETE = handler(async (request: Request, ctx: RouteContext<'/api/admin/users/[id]'>) => {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;
  const { id, error } = routeId((await ctx.params).id);
  if (error) return error;
  const accounts = await listAccounts();
  const target = accounts.find((a) => a.id === id);
  if (!target) return notFound();
  const active = activeAdmins(accounts);
  if (target.role === 'admin' && !target.disabled && active.length === 1) {
    return fail('Cannot delete the last administrator');
  }

  // the removed account's files move to an active user, so nothing is orphaned
  const transferTo = new URL(request.url).searchParams.get('transferTo');
  const heir =
    accounts.find((a) => a.id === transferTo && a.id !== id && !a.disabled) ??
    active.find((a) => a.id !== id) ??
    accounts.find((a) => a.id !== id && !a.disabled);
  if (!heir) return fail('No active account can receive the files');
  for (const project of await listProjects()) {
    if (project.ownerId === id) await updateProject(project.id, { ownerId: heir.id });
  }
  await revokeUserSessions(id);
  await deleteAccount(id);
  return json({ ok: true, transferredTo: heir.id });
});

export const GET = handler(async (_request: Request, ctx: RouteContext<'/api/admin/users/[id]'>) => {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;
  const { id, error } = routeId((await ctx.params).id);
  if (error) return error;
  const account = await getAccount(id);
  return account ? json(account) : notFound();
});
