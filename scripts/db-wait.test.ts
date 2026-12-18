// PostgreSQL startup-error detection for the connection retry loop.
import { isStarting } from '../packages/db/src/client';

const check = (label: string, got: boolean, want: boolean) => {
  if (got !== want) throw new Error(`${label}: expected ${want}, got ${got}`);
};
check('connection refused code', isStarting({ code: 'ECONNREFUSED' }), true);
check('server starting code', isStarting(new Error('outer', { cause: { code: '57P03' } })), true);
check('message fallback', isStarting(new Error('the database system is starting up')), true);
check('bad password fails fast', isStarting(Object.assign(new Error('password authentication failed'), { code: '28P01' })), false);
check('missing database fails fast', isStarting(Object.assign(new Error('database "x" does not exist'), { code: '3D000' })), false);
console.log('db wait helpers: OK');
