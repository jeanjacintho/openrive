import { isMcpStateless, statelessMethodError } from '../apps/web/src/lib/server/mcp-mode';

function check(condition: unknown, message: string) {
  if (!condition) throw new Error(`MCP stateless test failed: ${message}`);
}

check(isMcpStateless({ OPENRIVE_MCP_STATELESS: 'auto', OPENRIVE_EDITION: 'cloud' }), 'auto must enable stateless mode on cloud');
check(!isMcpStateless({ OPENRIVE_MCP_STATELESS: 'auto', OPENRIVE_EDITION: 'self_hosted' }), 'auto must keep stateful mode on self-hosted');
check(isMcpStateless({ OPENRIVE_MCP_STATELESS: 'true', OPENRIVE_EDITION: 'local' }), 'true must force stateless mode');
check(!isMcpStateless({ OPENRIVE_MCP_STATELESS: 'false', OPENRIVE_EDITION: 'cloud' }), 'false must force stateful mode');

check(statelessMethodError('POST') === null, 'stateless mode accepts POST');
for (const method of ['GET', 'DELETE', 'PUT']) {
  const error = statelessMethodError(method);
  check(error?.status === 405, `${method} must return 405 in stateless mode`);
  check(error?.headers.get('allow') === 'POST', `${method} 405 must advertise allow: POST`);
}
console.log('MCP stateless mode checks passed');
