import { Button, Group, Modal, NumberInput, Stack } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { DEFAULT_MATERIAL, type Filament, type Job } from '../shared/types';
import { FilamentInput } from './FilamentInput';

interface Props {
  job: Job | null;
  onClose: () => void;
  onSave: (id: number, patch: { durationMin: number; filaments: Filament[] }) => void;
}

export function EditModal({ job, onClose, onSave }: Props) {
  const [duration, setDuration] = useState<number | string>(0);
  const [filaments, setFilaments] = useState<Filament[]>([]);
  useEffect(() => {
    if (job) {
      setDuration(job.durationMin);
      setFilaments(job.filaments);
    }
  }, [job]);

  return (
    <Modal opened={!!job} onClose={onClose} title={job?.modelName ?? ''}>
      <Stack>
        <NumberInput label="Duration (min)" min={1} value={duration} onChange={setDuration} />
        {filaments.map((f, i) => (
          <FilamentInput
            key={i}
            label={i === 0 ? 'Filaments' : undefined}
            value={f}
            onChange={(v) => setFilaments((l) => l.map((x, j) => (j === i ? v : x)))}
            onRemove={filaments.length > 1 ? () => setFilaments((l) => l.filter((_, j) => j !== i)) : undefined}
          />
        ))}
        <Group justify="space-between">
          <Button
            variant="default"
            size="xs"
            leftSection={<IconPlus size={14} />}
            onClick={() => setFilaments((l) => [...l, { material: DEFAULT_MATERIAL, color: '' }])}
          >
            Filament
          </Button>
          <Button onClick={() => job && onSave(job.id, { durationMin: Number(duration), filaments })}>Save</Button>
        </Group>
      </Stack>
    </Modal>
  );
}
