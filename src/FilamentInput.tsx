import { ActionIcon, CheckIcon, ColorSwatch, Group, Input, Select, SimpleGrid, Tooltip } from '@mantine/core';
import { IconX } from '@tabler/icons-react';
import { BAMBU_FILAMENTS } from '../shared/bambu-filaments';
import { type Filament, MATERIALS } from '../shared/types';
import { hexBg, swatchBg } from './format';

/** Dark check mark on light swatches, white on dark ones. */
const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1, 7), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 160;
};

export function FilamentDot({ filament, size = 16 }: { filament: Filament; size?: number }) {
  const bg = swatchBg(filament);
  return <ColorSwatch size={size} color={bg} styles={{ colorOverlay: { background: bg } }} />;
}

interface Props {
  value: Filament;
  onChange: (f: Filament) => void;
  onRemove?: () => void;
  label?: string;
}

export function FilamentInput({ value, onChange, onRemove, label }: Props) {
  const colors = BAMBU_FILAMENTS.find((t) => t.type === value.material)?.colors ?? [];
  const selected = value.color.trim().toLowerCase();
  const known = colors.some((c) => c.name.toLowerCase() === selected);

  return (
    <SimpleGrid cols={2} spacing="md">
      <Group gap="xs" wrap="nowrap" align="flex-start">
        <Select
          label={label ?? 'Filament'}
          aria-label="Filament type"
          flex={1}
          searchable
          data={MATERIALS.includes(value.material) ? MATERIALS : [...MATERIALS, value.material]}
          value={value.material}
          onChange={(m) => {
            const material = m ?? value.material;
            const next = BAMBU_FILAMENTS.find((t) => t.type === material)?.colors ?? [];
            // Keep the colour when the new type also has it (e.g. Black), otherwise ask again.
            const same = next.find((c) => c.name.toLowerCase() === selected);
            onChange({ material, color: same ? same.name : '' });
          }}
          allowDeselect={false}
        />
        {onRemove && (
          <ActionIcon variant="subtle" color="gray" size="input-sm" mt={25} onClick={onRemove} aria-label="Remove filament">
            <IconX size={16} />
          </ActionIcon>
        )}
      </Group>
      <Input.Wrapper label={value.color || 'Pick a colour'}>
        <Group gap={6} mt={4}>
        {value.color && !known && (
          <Tooltip label={`${value.color} (not a Bambu Lab colour)`} withArrow>
            <ColorSwatch size={26} color={swatchBg(value)} c="white">
              <CheckIcon size={12} />
            </ColorSwatch>
          </Tooltip>
        )}
        {colors.map((c) => {
          const bg = hexBg(c.hex)!;
          const active = c.name.toLowerCase() === selected;
          return (
            <Tooltip key={c.name} label={c.name} withArrow openDelay={150}>
              <ColorSwatch
                component="button"
                type="button"
                size={26}
                color={bg}
                styles={{ colorOverlay: { background: bg } }}
                aria-label={c.name}
                aria-pressed={active}
                onClick={() => onChange({ ...value, color: active ? '' : c.name })}
                c={isLight(c.hex[0]) ? 'dark' : 'white'}
                style={{
                  cursor: 'pointer',
                  outline: active ? '2px solid var(--mantine-primary-color-filled)' : undefined,
                  outlineOffset: 2,
                }}
              >
                {active && <CheckIcon size={12} />}
              </ColorSwatch>
            </Tooltip>
          );
        })}
        </Group>
      </Input.Wrapper>
    </SimpleGrid>
  );
}
