import { Alert, Button, Card, Group, NumberInput, Stack, TextInput } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { DEFAULT_MATERIAL, type Filament, type Settings, type Queue } from '../shared/types';
import { api } from './api';
import { FilamentInput } from './FilamentInput';

interface Props {
  settings: Settings;
  onAdded: (q: Queue, count: number) => void;
}

const blank = (): Filament => ({ material: DEFAULT_MATERIAL, color: '' });

export function AddForm({ settings, onAdded }: Props) {
  const keep = settings.multiColorMode === 'keep';
  const [url, setUrl] = useState('');
  const [filaments, setFilaments] = useState<Filament[]>([blank()]);
  const [manual, setManual] = useState(false);
  const [name, setName] = useState('');
  const [duration, setDuration] = useState<number | string>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rows = keep ? filaments : filaments.slice(0, 1);
  const setRow = (i: number, f: Filament) => setFilaments((list) => list.map((x, j) => (j === i ? f : x)));

  // Keep-colours mode: pre-fill the filament rows from the variant.
  const prefill = async () => {
    if (!keep || !url.trim() || rows.some((f) => f.color)) return;
    try {
      const p = await api.preview(url.trim());
      const fils = p.plates[0]?.filaments ?? [];
      if (fils.length) setFilaments(fils);
    } catch {
      /* the Add button reports scrape errors */
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.add({
        url: url.trim(),
        filaments: rows.filter((f) => f.color.trim()),
        ...(manual ? { name: name.trim() || undefined, durationMin: Number(duration) || undefined } : {}),
      });
      onAdded(res.queue, res.jobs.length);
      setUrl('');
      setName('');
      setDuration('');
      setManual(false);
      setFilaments((list) => (keep ? [blank()] : list.slice(0, 1)));
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg);
      if (/by hand/.test(msg)) setManual(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card withBorder component="form" onSubmit={(e) => (e.preventDefault(), void submit())}>
      <Stack gap="sm">
        <TextInput
          label="MakerWorld link"
          placeholder="https://makerworld.com/en/models/…#profileId-…"
          value={url}
          onChange={(e) => setUrl(e.currentTarget.value)}
          onBlur={prefill}
        />
        {rows.map((f, i) => (
          <FilamentInput
            key={i}
            label={i === 0 ? 'Filament' : undefined}
            value={f}
            onChange={(v) => setRow(i, v)}
            onRemove={keep && rows.length > 1 ? () => setFilaments((l) => l.filter((_, j) => j !== i)) : undefined}
          />
        ))}
        {manual && (
          <Group grow align="flex-end">
            <TextInput label="Name" value={name} onChange={(e) => setName(e.currentTarget.value)} />
            <NumberInput label="Duration (min)" min={1} value={duration} onChange={setDuration} />
          </Group>
        )}
        {error && (
          <Alert color="red" variant="light">
            {error}
          </Alert>
        )}
        <Group justify="space-between">
          <Group gap="xs">
            {keep && (
              <Button variant="default" size="xs" leftSection={<IconPlus size={14} />} onClick={() => setFilaments((l) => [...l, blank()])}>
                Filament
              </Button>
            )}
            {!manual && (
              <Button variant="subtle" size="xs" color="gray" onClick={() => setManual(true)}>
                Enter details by hand
              </Button>
            )}
          </Group>
          <Button type="submit" loading={busy} disabled={!url.trim() && !manual}>
            Add to queue
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
