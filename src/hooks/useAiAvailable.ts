import { useEffect, useState } from 'react';

/** True once the server reports that its Gemini key is configured. */
export function useAiAvailable(): boolean {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/voice-status', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => setAvailable(data?.configured === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return available;
}
