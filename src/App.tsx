import { ActionIcon, Alert, Badge, Button, Card, Container, Divider, Group, Loader, Stack, Text, Timeline, Title, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconArrowsExchange, IconCheck, IconClock, IconSettings, IconSnowflake } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import { type Job, type Settings, type Queue, filamentLabel, slotCount } from '../shared/types';
import { AddForm } from './AddForm';
import { api } from './api';
import { EditModal } from './EditModal';
import { fmtDuration, fmtTime } from './format';
import { Cover, JobCard, JobInfo } from './JobCard';
import { SettingsDrawer } from './SettingsDrawer';

export function App() {
  const [queue, setQueue] = useState<Queue | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editing, setEditing] = useState<Job | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [q, s] = await Promise.all([api.queue(), api.settings()]);
      setQueue(q);
      setSettings(s);
      setLoadError(null);
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const t = setInterval(refresh, 30_000);
    return () => clearInterval(t);
  }, [refresh]);

  // Run an action that returns the new queue; show failures as a notification.
  const act = async (fn: () => Promise<Queue>) => {
    try {
      setQueue(await fn());
      setSettings(await api.settings());
    } catch (e) {
      notifications.show({ color: 'red', message: (e as Error).message });
    }
  };

  if (!queue || !settings)
    return (
      <Container size="md" py="xl">
        {loadError ? <Alert color="red">Cannot reach the print-queue server: {loadError}</Alert> : <Loader />}
      </Container>
    );

  const { printing, jobs, now } = queue;
  const showSlot = slotCount(settings) > 1;
  const loaded = settings.loaded.slice(0, slotCount(settings));

  return (
    <Container size="md" py="lg">
      <Stack>
        <Group justify="space-between">
          <Title order={2}>Print queue</Title>
          <Group gap="xs">
            {loaded.map((f, i) => (
              <Badge key={i} variant="default">
                {showSlot ? `${i + 1}: ` : 'loaded: '}
                {filamentLabel(f)}
              </Badge>
            ))}
            <ActionIcon variant="default" size="lg" onClick={() => setSettingsOpen(true)} aria-label="Settings">
              <IconSettings size={18} />
            </ActionIcon>
          </Group>
        </Group>

        <AddForm
          settings={settings}
          onAdded={(q, n) => {
            setQueue(q);
            notifications.show({ color: 'green', message: n > 1 ? `Added ${n} plates` : 'Added to queue' });
          }}
        />

        {printing && (
          <Card withBorder>
            <Group wrap="nowrap">
              <Cover job={printing} />
              <JobInfo job={printing}>
                <Text size="sm">
                  Printing — ends at <b>{fmtTime(printing.endsAt, now)}</b>
                </Text>
              </JobInfo>
              <Stack gap="xs">
                <Button color="green" leftSection={<IconCheck size={16} />} onClick={() => act(() => api.status(printing.id, 'done'))}>
                  Print finished
                </Button>
                <Button variant="subtle" color="gray" size="xs" onClick={() => act(() => api.status(printing.id, 'queued'))}>
                  Back to queue
                </Button>
              </Stack>
            </Group>
          </Card>
        )}

        <Divider label={`Queue · ${jobs.length}`} labelPosition="left" />

        {queue.waitUntil && (
          <Alert variant="light" icon={<IconClock size={18} />}>
            Nothing can start right now — next start {fmtTime(queue.waitUntil, now)}.
          </Alert>
        )}
        {jobs.length === 0 && (
          <Text c="dimmed" ta="center" py="lg">
            The queue is empty. Paste a MakerWorld link above.
          </Text>
        )}
        <Timeline bulletSize={22} lineWidth={2} active={jobs.length * 2 + queue.swaps.length}>
          {jobs.flatMap((job) => [
            ...job.swaps.map((s, i) => (
              <Timeline.Item
                key={`swap-${job.id}-${i}`}
                color="orange"
                lineVariant="dashed"
                bullet={<IconArrowsExchange size={12} />}
                styles={{ itemBullet: { transform: 'scale(0.75)' } }}
                title={
                  <Text size="sm" c="dimmed">
                    {s.during ? 'Swap during the print' : 'Swap filament'} — {showSlot ? `slot ${s.slot}: ` : ''}
                    {filamentLabel(s.from)} → {filamentLabel(s.to)}
                  </Text>
                }
              />
            )),
            <Timeline.Item
              key={job.id}
              bullet={<IconClock size={13} />}
              title={
                <Tooltip label={`Planned ${fmtTime(job.plannedStart, now)} → ${fmtTime(job.plannedEnd, now)}`} position="right" withArrow>
                  <Text span fw={700}>
                    {fmtDuration(job.durationMin)}
                  </Text>
                </Tooltip>
              }
            >
              <JobCard
                job={job}
                canStart={!printing}
                onStart={() => act(() => api.status(job.id, 'printing'))}
                onEdit={() => setEditing(job)}
                onRemove={() => act(() => api.remove(job.id))}
              />
            </Timeline.Item>,
            ...(settings.gapMin > 0
              ? [
                  <Timeline.Item
                    key={`gap-${job.id}`}
                    color="gray"
                    lineVariant="dashed"
                    bullet={<IconSnowflake size={12} />}
                    styles={{ itemBullet: { transform: 'scale(0.75)' } }}
                    title={
                      <Text size="sm" c="dimmed">
                        <b>{fmtDuration(settings.gapMin)}</b> — cool down, clear the plate
                      </Text>
                    }
                  />,
                ]
              : []),
          ])}
        </Timeline>
      </Stack>

      <EditModal
        job={editing}
        onClose={() => setEditing(null)}
        onSave={(id, patch) => {
          setEditing(null);
          void act(() => api.edit(id, patch));
        }}
      />
      <SettingsDrawer
        opened={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={async (s) => {
          setSettingsOpen(false);
          try {
            setSettings(await api.saveSettings(s));
            setQueue(await api.queue());
          } catch (e) {
            notifications.show({ color: 'red', message: (e as Error).message });
          }
        }}
      />
    </Container>
  );
}
