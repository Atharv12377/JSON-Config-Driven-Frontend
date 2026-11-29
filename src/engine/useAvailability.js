import { useEffect, useState } from 'react';

export function useAvailability(flowId, field, formData) {
  const [result, setResult] = useState(null);
  const query = new URLSearchParams({ flowId, field: field?.fieldId ?? '' });
  const dependencies = field?.availability?.dependsOn;
  const ready = dependencies?.every((key) => String(formData[key] ?? '').trim());
  if (ready) dependencies.forEach((key) => query.set(key, formData[key]));
  const url = ready ? `/api/availability?${query}` : '';

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        if (!controller.signal.aborted) setResult({ url, used: data.used });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ url, error: error.message || 'Unable to load availability.' });
      });
    return () => controller.abort();
  }, [url]);

  if (!dependencies) return {};
  if (!ready) return { waiting: true, message: 'Complete the availability details first.' };
  if (result?.url !== url) return { waiting: true, message: 'Checking availability…' };
  if (result.error) return { waiting: true, message: result.error };
  return { used: Object.assign(Object.create(null), result.used) };
}
