import { useCallback, useEffect, useState } from 'react';
import { ApiError } from './api';

export type AsyncState<T> = { status: 'loading' } | { status: 'error'; error: ApiError | Error } | { status: 'ok'; data: T };

export function useAsync<T>(load: () => Promise<T>) {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });
  const run = useCallback(() => {
    setState({ status: 'loading' });
    load().then((data) => setState({ status: 'ok', data }), (error: Error) => setState({ status: 'error', error }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(run, [run]);
  return [state, run] as const;
}
