import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { postAuthPath } from './auth';
import { useSession } from './session';

/** The session for the sign-in and sign-up pages, which nobody signed in needs to see. */
export function useAuthPage() {
  const router = useRouter();
  const session = useSession();
  const { authEnabled, account, loaded, refresh } = session;

  useEffect(() => {
    if (!loaded) void refresh();
  }, [loaded, refresh]);

  // already signed in, or this server does not use sign-in at all
  useEffect(() => {
    if (loaded && (!authEnabled || account)) router.replace(postAuthPath());
  }, [loaded, authEnabled, account, router]);

  return session;
}
