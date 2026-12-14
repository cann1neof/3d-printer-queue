import type { Filament, Job, JobStatus, Preview, Settings, Queue } from '../shared/types';

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status})`);
  return data as T;
}

export interface AddBody {
  url: string;
  filaments: Filament[];
  name?: string;
  durationMin?: number;
}

export const api = {
  queue: () => call<Queue>('GET', '/api/queue'),
  settings: () => call<Settings>('GET', '/api/settings'),
  saveSettings: (s: Partial<Settings>) => call<Settings>('PUT', '/api/settings', s),
  preview: (url: string) => call<Preview>('POST', '/api/preview', { url }),
  add: (body: AddBody) => call<{ jobs: Job[]; queue: Queue }>('POST', '/api/jobs', body),
  status: (id: number, status: JobStatus) => call<Queue>('POST', `/api/jobs/${id}/status`, { status }),
  edit: (id: number, patch: { durationMin?: number; filaments?: Filament[] }) => call<Queue>('PATCH', `/api/jobs/${id}`, patch),
  remove: (id: number) => call<Queue>('DELETE', `/api/jobs/${id}`),
};
