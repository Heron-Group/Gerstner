import { useMemo, type ReactNode } from 'react';
import {
  closeNeighbours,
  FIELD_SIZES,
  stepsFor,
  withFieldSize,
  type FieldSize,
  type Issue,
  type Programme,
  type SeriesRoute,
  type Spacing,
} from '../../engine';
import { StateBadge } from '../badges';
import { FieldRow, NumberField, Segmented } from '../fields';
import type { Palette } from '../hooks';
import { ChevronDownIcon } from '../icons';
import { SectionHeader, Toggle, cx } from '../primitives';
import type { Update } from '../store';
import { ColourField } from '../components/OklchPicker';
import { SeriesRing, SeriesStrip } from '../components/SeriesStrip';

export interface PanelProps {
  programme: Programme;
  update: Update;
  palette: Palette;
  issues: Issue[];
}

/** Rows sit in a 16px-padded column, as in the IEC Lab's Design tab. */
export function Rows({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('px-4 pb-2', className)}>{children}</div>;
}

/** A Toggle placed in a property row, nudged so its label lines up with the 80px label column. */
export function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <div className="-mx-2">
      <Toggle label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

export function Select<T extends string>({ label, value, options, onChange, disabled }: { label: string; value: T; options: { value: T; label: string }[]; onChange?: (v: T) => void; disabled?: boolean }) {
  return (
    <div className="relative flex min-w-0 flex-1 items-center">
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value as T)}
        className="h-6 w-full min-w-0 cursor-pointer appearance-none rounded border border-transparent bg-hover pr-6 pl-1.5 text-ui text-text outline-none hover:border-border focus:border-accent disabled:cursor-not-allowed disabled:text-faint disabled:hover:border-transparent"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-1.5 text-muted">
        <ChevronDownIcon />
      </span>
    </div>
  );
}

// ---- Pieces ----------------------------------------------------------------

export function PiecesPanel({ programme, update }: PanelProps) {
  const el = programme.element;
  return (
    <>
      <SectionHeader>Shape</SectionHeader>
      <Rows>
        <FieldRow label="Shape">
          <Select label="Shape" value="square" options={[{ value: 'square', label: 'Square' }]} disabled />
        </FieldRow>
      </Rows>
      <SectionHeader>Spacing</SectionHeader>
      <Rows>
        <NumberField label="Gap" value={el.gap} integer min={0} max={6} title="Gap between pieces, px at 100%" onChange={(gap) => update((p) => ({ ...p, element: { ...p.element, gap } }), 'gap')} />
        <NumberField label="Frame width" value={el.frameWidth} integer min={0} max={40} title="Frame around the pieces, px at 100%" onChange={(frameWidth) => update((p) => ({ ...p, element: { ...p.element, frameWidth } }), 'frameWidth')} />
        <ColourField label="Frame colour" value={el.frameColour} onChange={(frameColour) => update((p) => ({ ...p, element: { ...p.element, frameColour } }), 'frameColour')} />
      </Rows>
    </>
  );
}

// ---- What changes ----------------------------------------------------------

export function VariablePanel() {
  const rows: [string, boolean][] = [
    ['Colour', true],
    ['Size', false],
    ['Rotation', false],
    ['Shape', false],
    ['Texture', false],
  ];
  return (
    <>
      <SectionHeader>Properties</SectionHeader>
      <Rows>
        {rows.map(([name, on]) => (
          <div key={name} className={cx('flex h-7 items-center gap-2 text-ui', on ? 'text-text' : 'text-faint opacity-50')} aria-disabled={!on}>
            <span className="flex-1">{name}</span>
            <span className="text-ui-sm text-faint">{on ? 'changes' : 'same for all'}</span>
            <StateBadge state={on ? 'set' : 'locked'} />
          </div>
        ))}
      </Rows>
    </>
  );
}

// ---- Colour series ---------------------------------------------------------

const ROUTES: { value: SeriesRoute; label: string }[] = [
  { value: 'lightness', label: 'Lightness' },
  { value: 'hue', label: 'Hue' },
  { value: 'chroma', label: 'Chroma' },
  { value: 'blend', label: 'Blend' },
];

const SPACINGS: { value: Spacing; label: string }[] = [
  { value: 'even', label: 'Even' },
  { value: 'easeIn', label: 'Slow start' },
  { value: 'easeOut', label: 'Slow end' },
  { value: 'easeInOut', label: 'Slow at both ends' },
];

export function SeriesPanel({ programme, update, palette }: PanelProps) {
  const s = programme.series;
  const warnings = useMemo(() => closeNeighbours(programme), [programme]);
  const setSeries = (patch: Partial<Programme['series']>, key?: string) => update((p) => ({ ...p, series: { ...p.series, ...patch } }), key);
  const hueRoute = s.route === 'hue' || s.route === 'blend';
  const endUnused = s.closed && s.route === 'hue';
  return (
    <>
      <SectionHeader>{stepsFor(programme.field.size)} steps</SectionHeader>
      <Rows className="pb-3">
        <SeriesStrip palette={palette} warnings={warnings} />
        {s.closed && (
          <div className="mt-3 flex justify-center">
            <SeriesRing palette={palette} size={120} />
          </div>
        )}
      </Rows>
      <SectionHeader>Colours</SectionHeader>
      <Rows>
        <ColourField label="Start" value={s.start} onChange={(start) => setSeries({ start }, 'start')} />
        <ColourField label="End" value={s.end} onChange={(end) => setSeries({ end }, 'end')} dim={endUnused} />
        <FieldRow label="Route">
          <Segmented value={s.route} options={ROUTES} onChange={(route) => setSeries({ route })} />
        </FieldRow>
        {hueRoute && (
          <FieldRow label="Hue goes">
            <Segmented
              value={s.hueDirection}
              onChange={(hueDirection) => setSeries({ hueDirection })}
              options={s.closed ? [{ value: 'shorter', label: 'Clockwise' }, { value: 'longer', label: 'Anticlockwise' }] : [{ value: 'shorter', label: 'Short way' }, { value: 'longer', label: 'Long way' }]}
            />
          </FieldRow>
        )}
        <ToggleRow label="Closed loop" checked={s.closed} onChange={() => setSeries({ closed: !s.closed })} />
        <FieldRow label="Spacing">
          <Select label="Spacing" value={s.spacing} options={SPACINGS} onChange={(spacing) => setSeries({ spacing })} />
        </FieldRow>
      </Rows>
    </>
  );
}

// ---- Field size ------------------------------------------------------------

export function FieldPanel({ programme, update, palette }: PanelProps) {
  const n = programme.field.size;
  const steps = stepsFor(n);
  return (
    <>
      <SectionHeader>Frame</SectionHeader>
      <Rows>
        <FieldRow label="Size">
          <Segmented
            value={String(n)}
            options={FIELD_SIZES.map((v) => ({ value: String(v), label: `${v}` }))}
            onChange={(v) => update((p) => withFieldSize(p, Number(v) as FieldSize))}
          />
        </FieldRow>
        <FieldRow label="Totals">
          <span className="text-ui text-text tabular-nums">
            Steps {steps} · Copies 4 · Pieces {n * n}
          </span>
        </FieldRow>
      </Rows>
      <SectionHeader>Series</SectionHeader>
      <Rows className="pb-3">
        <SeriesStrip palette={palette} stretch />
      </Rows>
    </>
  );
}

// ---- Quarters --------------------------------------------------------------

export function QuartersPanel({ programme }: PanelProps) {
  const n = programme.field.size;
  const m = n / 2;
  const S = 120;
  const q = S / 2;
  const cell = (q - 6) / m;
  return (
    <>
      <SectionHeader>Structure</SectionHeader>
      <Rows className="pb-3">
        <div className="flex justify-center py-2">
          <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`${n} by ${n} frame in four quarters, each one full series`}>
            {[0, 1, 2, 3].map((k) => {
              const ox = (k % 2) * q + 3;
              const oy = Math.floor(k / 2) * q + 3;
              return (
                <g key={k}>
                  {Array.from({ length: m * m }, (_, i) => (
                    <rect key={i} x={ox + (i % m) * cell + 0.5} y={oy + Math.floor(i / m) * cell + 0.5} width={cell - 1} height={cell - 1} rx={0.5} fill="var(--c-active)" />
                  ))}
                  <text x={ox + (q - 6) / 2} y={oy + (q - 6) / 2} textAnchor="middle" dominantBaseline="central" fontSize={10} fill="var(--c-text)">
                    1–{m * m}
                  </text>
                </g>
              );
            })}
            <path d={`M${q} 0V${S}M0 ${q}H${S}`} stroke="var(--c-accent)" strokeWidth={1} />
            <rect x={0.5} y={0.5} width={S - 1} height={S - 1} fill="none" stroke="var(--c-border)" />
          </svg>
        </div>
        <FieldRow label="Quarters">
          <span className="text-ui text-text tabular-nums">
            4 × {m}×{m} · one full series each
          </span>
        </FieldRow>
      </Rows>
    </>
  );
}

// ---- Labels ----------------------------------------------------------------

export function LabelsPanel({ programme, update }: PanelProps) {
  return (
    <>
      <SectionHeader>Labels</SectionHeader>
      <Rows>
        <FieldRow label="Style">
          <Segmented
            value={programme.notation.labels}
            options={[
              { value: 'number', label: 'Number' },
              { value: 'letter', label: 'Letter' },
              { value: 'none', label: 'None' },
            ]}
            onChange={(labels) => update((p) => ({ ...p, notation: { ...p.notation, labels } }))}
          />
        </FieldRow>
        <ToggleRow
          label="Innovators see labels"
          checked={programme.notation.showLabelsToInnovator}
          onChange={() => update((p) => ({ ...p, notation: { ...p.notation, showLabelsToInnovator: !p.notation.showLabelsToInnovator } }))}
        />
      </Rows>
    </>
  );
}

// ---- Innovator view (handover) ----------------------------------------------

export function HandoverPanel({ programme, update }: PanelProps) {
  return (
    <>
      <SectionHeader>Innovator view</SectionHeader>
      <Rows>
        <label className="flex items-start gap-2 py-0.5">
          <span className="w-20 shrink-0 pt-1 text-ui text-muted">Intro</span>
          <textarea
            rows={5}
            value={programme.roles.innovatorIntro}
            placeholder="What should innovators try first?"
            onChange={(e) => update((p) => ({ ...p, roles: { ...p.roles, innovatorIntro: e.target.value } }), 'intro')}
            className="min-w-0 flex-1 resize-y rounded border border-transparent bg-hover px-1.5 py-1 text-ui text-text outline-none placeholder:text-faint hover:border-border focus:border-accent"
          />
        </label>
        <ToggleRow
          label="Show search space"
          checked={programme.roles.innovatorCanSeeSpaceSize}
          onChange={() => update((p) => ({ ...p, roles: { ...p.roles, innovatorCanSeeSpaceSize: !p.roles.innovatorCanSeeSpaceSize } }))}
        />
      </Rows>
    </>
  );
}
