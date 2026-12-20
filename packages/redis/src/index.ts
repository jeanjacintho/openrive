import { createClient, type RedisClientType } from 'redis';

const INCREMENT_WITH_TTL = `
local value = redis.call('INCR', KEYS[1])
if value == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return value
`;

type RedisClient = RedisClientType;

export interface RedisInfrastructure {
  consume(key: string, rule: { window: number; max: number }): Promise<{ allowed: boolean; retryAfter: number | null }>;
  ping(): Promise<void>;
}

export interface RedisInfrastructureOptions {
  url: string;
  /** A stable namespace prevents collisions with other OpenRive Redis users. */
  namespace?: string;
  /** Defaults to 10 seconds, which is enough to identify a stalled startup. */
  connectTimeoutMs?: number;
}

class RedisInfrastructureImpl implements RedisInfrastructure {
  private readonly prefix: string;

  constructor(
    private readonly client: RedisClient,
    namespace: string,
  ) {
    this.prefix = `openrive:${namespace}:`;
  }

  private key(key: string): string {
    return `${this.prefix}${key}`;
  }

  async consume(key: string, rule: { window: number; max: number }): Promise<{ allowed: boolean; retryAfter: number | null }> {
    if (!Number.isInteger(rule.window) || rule.window <= 0) {
      throw new RangeError('Redis counter TTL must be a positive integer');
    }
    const value = await this.client.eval(INCREMENT_WITH_TTL, {
      keys: [this.key(`rate-limit:${key}`)],
      arguments: [String(rule.window)],
    });
    const count = Number(value);
    if (!Number.isSafeInteger(count)) throw new Error('Redis returned an invalid counter value');
    const allowed = count <= rule.max;
    return { allowed, retryAfter: allowed ? null : rule.window };
  }

  async ping(): Promise<void> {
    await this.client.ping();
  }
}

/**
 * Connects once and fails startup when Redis is configured but unavailable.
 * Silently falling back to local memory would make rate limits incorrect across
 * replicas, so callers should only omit this integration when Redis is unused.
 */
export async function createRedisInfrastructure(options: RedisInfrastructureOptions): Promise<RedisInfrastructure> {
  const namespace = options.namespace?.trim() || 'default';
  const connectTimeoutMs = options.connectTimeoutMs ?? 10_000;
  if (!Number.isInteger(connectTimeoutMs) || connectTimeoutMs <= 0) {
    throw new RangeError('Redis connection timeout must be a positive integer');
  }
  let initialConnected = false;
  const client = createClient({
    url: options.url,
    socket: {
      connectTimeout: connectTimeoutMs,
      reconnectStrategy: (retries) => {
        if (!initialConnected) return new Error('Redis initial connection failed');
        return Math.min(retries * 100, 3_000);
      },
    },
  });
  client.on('error', (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[redis] connection error', message);
  });
  await client.connect();
  initialConnected = true;
  return new RedisInfrastructureImpl(client, namespace);
}
