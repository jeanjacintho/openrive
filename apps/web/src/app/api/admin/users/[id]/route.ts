import { deleteAccountAndTransferProjects, getAccount, listAccounts, updateAccount } from '@openrive/auth';
import { CannotDeleteLastAdminError, TransferHeirError, listProjects } from '@openrive/db';
import { adminUpdateUserSchema, isActiveAdministrator, isAdministratorRole } from '@openrive/shared';
import { requireAdmin } from '@/lib/server/auth';
import { body, fail, handler, json, notFound, routeId } from '@/lib/server/route';

export const dynamic = 'force-dynamic';

const activeAdmins = (accounts: { id: string; role: string; disabled: boolean; banned?: boolean }[]) =>
  accounts.filter(isActiveAdministrator);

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
  const losingLastAdmin = isActiveAdministrator(target) && admins.length === 1
    && (!isAdministratorRole(parsed.data.role ?? target.role) || parsed.data.disabled === true);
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
  if (isActiveAdministrator(target) && active.length === 1) {
    return fail('Cannot delete the last administrator');
  }

  // the removed account's files move to an active user, so nothing is orphaned
  const transferTo = new URL(request.url).searchParams.get('transferTo');
  const heir = accounts.find((a) => a.id === transferTo && a.id !== id && !a.disabled) ?? active.find((a) => a.id !== id);
  const hasOwnedProjects = (await listProjects()).some((project) => project.ownerId === id);
  if (hasOwnedProjects && !heir) return fail('An active user is required to receive the account files', 409);
  // Deleting the user cascades sessions/accounts/memberships; API keys and MCP
  // requests resolve the user on every request, so they stop authorizing too.
  try {
    const deleted = await deleteAccountAndTransferProjects(id, heir?.id);
    if (!deleted) return notFound();
    return json({ ok: true, transferredTo: heir?.id ?? null });
  } catch (e) {
    if (e instanceof CannotDeleteLastAdminError) return fail(e.message, 409);
    if (e instanceof TransferHeirError) return fail(e.message, 409);
    throw e;
  }
});

export const GET = handler(async (_request: Request, ctx: RouteContext<'/api/admin/users/[id]'>) => {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;
  const { id, error } = routeId((await ctx.params).id);
  if (error) return error;
  const account = await getAccount(id);
  return account ? json(account) : notFound();
});
