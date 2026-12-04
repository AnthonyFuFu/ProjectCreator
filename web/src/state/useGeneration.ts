import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { GenerationState } from '../api/types';

/** Live GenerationState for a generation id (SSE with polling fallback). */
export function useGeneration(id: string | undefined) {
  const [state, setState] = useState<GenerationState>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!id) return;
    setState(undefined);
    setError(undefined);
    return api.subscribe(
      id,
      (s) => {
        setError(undefined);
        setState(s);
      },
      (e) => setError(e.message)
    );
  }, [id]);

  return { state, error };
}
