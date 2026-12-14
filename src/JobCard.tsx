import { ActionIcon, Badge, Button, Card, Group, Image, Stack, Text, ThemeIcon, Tooltip } from '@mantine/core';
import { IconAlertTriangle, IconBox, IconExternalLink, IconMoon, IconPencil, IconPlayerPlay, IconTrash } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import type { Job, ScheduledJob } from '../shared/types';
import { FilamentDot } from './FilamentInput';

export function Cover({ job, size = 72 }: { job: Job; size?: number }) {
  return job.cover ? (
    <Image src={job.cover} w={size} h={size} radius="md" fit="cover" alt="" />
  ) : (
    <ThemeIcon variant="light" color="gray" size={size} radius="md">
      <IconBox />
    </ThemeIcon>
  );
}

export function JobInfo({ job, children }: { job: Job; children?: ReactNode }) {
  return (
    <Stack gap={4} flex={1} miw={0}>
      <Text fw={600} truncate>
        {job.modelName}
      </Text>
      <Group gap="xs">
        {job.variantName && (
          <Text size="sm" c="dimmed" truncate maw={260}>
            {job.variantName}
          </Text>
        )}
        {job.plateTotal > 1 && (
          <Badge variant="light" color="gray">
            plate {job.plate} of {job.plateTotal}
          </Badge>
        )}
      </Group>
      <Group gap="md">
        {job.filaments.map((f, i) => (
          <Group key={i} gap={6}>
            <FilamentDot filament={f} size={14} />
            <Text size="sm">
              {f.material} {f.color}
            </Text>
          </Group>
        ))}
      </Group>
      {children}
    </Stack>
  );
}

interface Props {
  job: ScheduledJob;
  canStart: boolean;
  onStart: () => void;
  onEdit: () => void;
  onRemove: () => void;
}

export function JobCard({ job, canStart, onStart, onEdit, onRemove }: Props) {
  return (
    <Card withBorder>
      <Group wrap="nowrap" align="flex-start">
        <Cover job={job} />
        <JobInfo job={job}>
          <Group gap="xs">
            {job.overnight && (
              <Badge variant="light" color="indigo" leftSection={<IconMoon size={12} />}>
                overnight
              </Badge>
            )}
            {job.swapDuringPrint && (
              <Badge variant="light" color="orange">
                swap during print
              </Badge>
            )}
            {job.warning && (
              <Tooltip label={job.warning}>
                <Badge color="red" leftSection={<IconAlertTriangle size={12} />}>
                  no legal slot
                </Badge>
              </Tooltip>
            )}
          </Group>
        </JobInfo>
        <Stack gap="xs" align="flex-end">
          <Group gap="xs" wrap="nowrap">
            <Button
              component="a"
              href={`/api/jobs/${job.id}/open`}
              target="_blank"
              rel="noreferrer"
              variant="default"
              size="xs"
              leftSection={<IconExternalLink size={14} />}
            >
              Open on MakerWorld
            </Button>
            <Button size="xs" leftSection={<IconPlayerPlay size={14} />} onClick={onStart} disabled={!canStart}>
              I started this print
            </Button>
          </Group>
          <Group gap={4}>
            <ActionIcon variant="subtle" color="gray" onClick={onEdit} aria-label="Edit">
              <IconPencil size={16} />
            </ActionIcon>
            <ActionIcon variant="subtle" color="red" onClick={onRemove} aria-label="Remove">
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        </Stack>
      </Group>
    </Card>
  );
}
