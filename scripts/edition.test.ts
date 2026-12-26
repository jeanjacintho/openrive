import { databaseTlsRequested, env, resetEnv } from '@openrive/shared/env';

const names = [
  'OPENRIVE_EDITION',
  'DATABASE_URL',
  'OPENRIVE_DATABASE_URL',
  'OPENRIVE_SMTP_URL',
  'RESEND_API_KEY',
  'OPENRIVE_EMAIL_FROM',
  'OPENRIVE_MCP_STATELESS',
] as const;
const saved = Object.fromEntries(names.map((name) => [name, process.env[name]]));

function check(condition: unknown, message: string) {
  if (!condition) throw new Error(`Edition test failed: ${message}`);
}

/** Reads the environment with only these variables set. */
function envWith(values: Partial<Record<(typeof names)[number], string>>) {
  for (const name of names) delete process.env[name];
  Object.assign(process.env, values);
  resetEnv();
  return env();
}

function rejects(values: Parameters<typeof envWith>[0]): boolean {
  try {
    envWith(values);
    return false;
  } catch {
    return true;
  }
}

const DATABASE_URL = 'postgres://openrive:openrive@localhost:5432/openrive';

try {
  check(envWith({}).OPENRIVE_EDITION === 'local', 'no database must infer local edition');
  check(envWith({ DATABASE_URL }).OPENRIVE_EDITION === 'self_hosted', 'a database server must infer self-hosted edition');
  check(rejects({ DATABASE_URL, OPENRIVE_EDITION: 'cloud' }), 'the removed cloud edition must stop startup instead of running as another edition');

  check(rejects({ RESEND_API_KEY: 're_test_key' }), 'RESEND_API_KEY must require OPENRIVE_EMAIL_FROM');
  check(rejects({ OPENRIVE_EMAIL_FROM: 'noreply@example.com' }), 'OPENRIVE_EMAIL_FROM must require a delivery method');
  check(!rejects({ RESEND_API_KEY: 're_test_key', OPENRIVE_EMAIL_FROM: 'noreply@example.com' }), 'Resend with a sender must be accepted');

  check(!envWith({}).OPENRIVE_MCP_STATELESS, 'MCP must keep sessions by default');
  check(!envWith({ OPENRIVE_MCP_STATELESS: 'auto' }).OPENRIVE_MCP_STATELESS, 'auto must keep MCP sessions');
  check(envWith({ OPENRIVE_MCP_STATELESS: 'true' }).OPENRIVE_MCP_STATELESS, 'true must force stateless MCP');

  check(databaseTlsRequested(undefined, true), 'OPENRIVE_DB_SSL must request TLS');
  check(databaseTlsRequested('postgres://u:p@h/db?sslmode=verify-full', false), 'sslmode=verify-full must request TLS');
  check(!databaseTlsRequested('postgres://u:p@h/db', false), 'plain URL must not request TLS');
  console.log('Edition configuration tests passed');
} finally {
  for (const name of names) {
    const value = saved[name];
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  resetEnv();
}
