import type { Edition } from '@openrive/shared/env';

type McpSettings = {
  OPENRIVE_MCP_STATELESS: 'auto' | 'true' | 'false';
  OPENRIVE_EDITION: Edition;
};

export function isMcpStateless(settings: McpSettings): boolean {
  return settings.OPENRIVE_MCP_STATELESS === 'true' || (settings.OPENRIVE_MCP_STATELESS === 'auto' && settings.OPENRIVE_EDITION === 'cloud');
}

export function statelessMethodError(method: string): Response | null {
  if (method === 'POST') return null;
  return Response.json({ error: 'Stateless MCP accepts POST requests only' }, { status: 405, headers: { allow: 'POST' } });
}
