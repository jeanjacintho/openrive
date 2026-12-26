import { getProjectMeta } from '@openrive/db';
import { handler, notFound } from '@/lib/server/route';
import { canSeeProject, requireIdAndUser } from '@/lib/server/auth';
import { readProjectRiv } from '@/lib/server/project-storage';

export const dynamic = 'force-dynamic';

export const GET = handler(async (_request: Request, ctx: RouteContext<'/api/projects/[id]/riv'>) => {
  const { id, user, error } = await requireIdAndUser(ctx);
  if (error) return error;
  const meta = await getProjectMeta(id);
  if (!meta || !canSeeProject(user, meta)) return notFound();
  const bytes = await readProjectRiv(id);
  if (!bytes) return notFound();
  const filename = `${meta.name.replace(/[^\w\- ]+/g, '').trim() || 'file'}.riv`;
  return new Response(new Uint8Array(bytes), {
    headers: {
      'content-type': 'application/octet-stream',
      'content-disposition': `attachment; filename="${filename}"`,
    },
  });
});
