import { Button, Drawer, Group, Input, NumberInput, SegmentedControl, Stack, Text, TextInput } from '@mantine/core';
import { useEffect, useState } from 'react';
import { DEFAULT_MATERIAL, type Filament, type Settings, slotCount } from '../shared/types';
import { FilamentInput } from './FilamentInput';

interface Props {
  opened: boolean;
  settings: Settings;
  onClose: () => void;
  onSave: (s: Settings) => void;
}

const empty: Filament = { material: DEFAULT_MATERIAL, color: '' };

export function SettingsDrawer({ opened, settings, onClose, onSave }: Props) {
  const [s, setS] = useState(settings);
  useEffect(() => {
    if (opened) {
      setS(settings);
    }
  }, [opened, settings]);

  const slots = slotCount(s);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((cur) => ({ ...cur, [k]: v }));

  return (
    <Drawer opened={opened} onClose={onClose} title="Settings" position="right">
      <Stack>
        <Input.Wrapper label="Feeder">
          <SegmentedControl
            fullWidth
            value={s.feederMode}
            onChange={(v) => set('feederMode', v as Settings['feederMode'])}
            data={[
              { value: 'single', label: 'Single spool' },
              { value: 'multi', label: 'AMS / BMCU (4 slots)' },
            ]}
          />
        </Input.Wrapper>
        <Input.Wrapper label="Multi-colour models" description="Applies to jobs added from now on.">
          <SegmentedControl
            fullWidth
            mt={4}
            value={s.multiColorMode}
            onChange={(v) => set('multiColorMode', v as Settings['multiColorMode'])}
            data={[
              { value: 'overwrite', label: 'One chosen filament' },
              { value: 'keep', label: 'Keep colours' },
            ]}
          />
        </Input.Wrapper>
        <Stack gap="xs">
          <Text size="sm" fw={500}>
            Loaded now
          </Text>
          {Array.from({ length: slots }, (_, i) => (
            <FilamentInput
              key={i}
              label={slots > 1 ? `Slot ${i + 1}` : undefined}
              value={s.loaded[i] ?? empty}
              onChange={(f) => set('loaded', s.loaded.map((x, j) => (j === i ? f : x)))}
            />
          ))}
        </Stack>
        <Group grow>
          <TextInput label="Sleep from" type="time" value={s.sleepFrom} onChange={(e) => set('sleepFrom', e.currentTarget.value)} />
          <TextInput label="Sleep to" type="time" value={s.sleepTo} onChange={(e) => set('sleepTo', e.currentTarget.value)} />
        </Group>
        <Group grow>
          <NumberInput
            label="Idle tolerance (min)"
            description="How early before wake-up a print may finish"
            min={0}
            value={s.idleToleranceMin}
            onChange={(v) => set('idleToleranceMin', Number(v) || 0)}
          />
          <NumberInput
            label="Gap between prints (min)"
            description="Cool down, clear the plate, swap filament"
            min={0}
            value={s.gapMin}
            onChange={(v) => set('gapMin', Number(v) || 0)}
          />
        </Group>
        <Button onClick={() => onSave(s)}>Save</Button>
      </Stack>
    </Drawer>
  );
}
