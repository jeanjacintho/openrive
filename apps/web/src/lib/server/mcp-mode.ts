export function statelessMethodError(method: string): Response | null {
  if (method === 'POST') return null;
  return Response.json({ error: 'Stateless MCP accepts POST requests only' }, { status: 405, headers: { allow: 'POST' } });
}
