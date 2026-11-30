import { useMemo } from 'react';
import {
  buildSeries,
  closeNeighbours,
  defaultRecipe,
  FIELD_SIZES,
  oklchToHex,
  render,
  stepsFor,
  withFieldSize,
  type FieldSize,
  type Issue,
  type Programme,
  type SeriesRoute,
  type Spacing,
  ease,
} from '../../engine';
import { ChipRow, Explain, Section, Segmented, Slider, Toggle, Button } from '../components/controls';
import { Frame } from '../components/Frame';
import { EyeIcon, LockIcon } from '../components/Icons';
import { ColourButton } from '../components/OklchPicker';
import { SeriesRing, SeriesStrip } from '../components/SeriesStrip';
import type { Palette } from '../hooks';
import type { Update } from '../store';
import { PANELS } from './panelMeta';
import styles from './designer.module.css';

export interface PanelProps {
  programme: Programme;
  update: Update;
  palette: Palette;
  issues: Issue[];
}

export function PanelIntro({ id }: { id: (typeof PANELS)[number]['id'] }) {
  const meta = PANELS.find((p) => p.id === id)!;
  return <Explain example={meta.example}>{meta.explain}</Explain>;
}

// ---- 1. Pieces -----------------------------------------------------------

export function PiecesPanel({ programme, update }: PanelProps) {
  const el = programme.element;
  return (
    <>
      <PanelIntro id="pieces" />
      <Section title="Shape">
        <div className={styles.lockedShape}>
          <div className={styles.shapeSquare} />
          <div>
            <div className={styles.lockedTitle}>
              <LockIcon size={12} /> Square, flat, all the same size
            </div>
            <p className={styles.muted}>More shapes will come later. For now every piece is a square, as in Carro 64.</p>
          </div>
        </div>
      </Section>
      <Section title="Spacing">
        <Slider label="Gap between pieces" value={el.gap} min={0} max={6} unit=" px" onChange={(gap) => update((p) => ({ ...p, element: { ...p.element, gap } }), 'gap')} />
        <Slider label="Frame width" value={el.frameWidth} min={0} max={40} unit=" px" onChange={(frameWidth) => update((p) => ({ ...p, element: { ...p.element, frameWidth } }), 'frameWidth')} />
      </Section>
      <Section title="Frame colour">
        <div className={styles.inlineRow}>
          <ColourButton label="Frame colour" value={el.frameColour} onChange={(frameColour) => update((p) => ({ ...p, element: { ...p.element, frameColour } }), 'frameColour')} />
          <span className={styles.muted}>Shows in the gaps and around the edge.</span>
        </div>
      </Section>
    </>
  );
}

// ---- 2. What changes -----------------------------------------------------

export function VariablePanel() {
  const rows = [
    { name: 'Colour', on: true, icon: <span className={styles.varIconColour} /> },
    { name: 'Size', on: false, icon: <span className={styles.varIconSize} /> },
    { name: 'Rotation', on: false, icon: <span className={styles.varIconRot} /> },
    { name: 'Shape', on: false, icon: <span className={styles.varIconShape} /> },
    { name: 'Texture', on: false, icon: <span className={styles.varIconTex} /> },
  ];
  return (
    <>
      <PanelIntro id="variable" />
      <Section title="Property">
        <ul className={styles.varList}>
          {rows.map((r) => (
            <li key={r.name} className={r.on ? styles.varOn : styles.varOff} aria-disabled={!r.on}>
              {r.icon}
              <span className={styles.varName}>{r.name}</span>
              <span className={styles.varState}>{r.on ? 'Changes' : <><LockIcon size={11} /> Same for all</>}</span>
            </li>
          ))}
        </ul>
        <p className={styles.muted}>
          Gerstner kept everything else the same so the eye reads only one thing: colour. When one property changes, every arrangement is a clear
          statement about that property.
        </p>
      </Section>
    </>
  );
}

// ---- 3. Colour series ----------------------------------------------------

const ROUTES: { value: SeriesRoute; label: string; uses: string }[] = [
  { value: 'lightness', label: 'Lightness', uses: 'Goes from the start’s lightness to the end’s. Chroma and hue stay as the start’s.' },
  { value: 'hue', label: 'Hue', uses: 'Turns from the start’s hue to the end’s. Lightness and chroma stay as the start’s.' },
  { value: 'chroma', label: 'Chroma', uses: 'Goes from grey-ish to vivid (or back). Lightness and hue stay as the start’s.' },
  { value: 'blend', label: 'Blend', uses: 'Lightness, chroma and hue all move together from start to end.' },
];

const SPACINGS: { value: Spacing; label: string }[] = [
  { value: 'even', label: 'Even' },
  { value: 'easeIn', label: 'Slow start' },
  { value: 'easeOut', label: 'Slow end' },
  { value: 'easeInOut', label: 'Slow ends' },
];

function CurveThumb({ spacing }: { spacing: Spacing }) {
  const pts = Array.from({ length: 21 }, (_, i) => {
    const t = i / 20;
    return `${2 + t * 36},${30 - ease(t, spacing) * 28}`;
  }).join(' ');
  return (
    <svg width="40" height="32" viewBox="0 0 40 32" aria-hidden>
      <rect x="1" y="1" width="38" height="30" rx="3" fill="none" stroke="currentColor" strokeOpacity=".15" />
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function SeriesPanel({ programme, update, palette, issues }: PanelProps) {
  const s = programme.series;
  const warnings = useMemo(() => closeNeighbours(programme), [programme]);
  const setSeries = (patch: Partial<Programme['series']>, key?: string) => update((p) => ({ ...p, series: { ...p.series, ...patch } }), key);
  const routeStrips = useMemo(
    () =>
      Object.fromEntries(
        ROUTES.map((r) => [r.value, buildSeries({ ...programme, field: { size: 6 }, series: { ...s, route: r.value } }).map(oklchToHex)]),
      ),
    [programme, s],
  );
  const seriesIssues = issues.filter((i) => i.panel === 'series' && i.code !== 'steps-close');
  const route = ROUTES.find((r) => r.value === s.route)!;
  const endUnused = s.closed && s.route === 'hue';

  return (
    <>
      <PanelIntro id="series" />
      <Section title={`The series · ${stepsFor(programme.field.size)} steps`} hint="Hover or focus a swatch to see its step number and values.">
        {s.closed ? (
          <div className={styles.ringWrap}>
            <SeriesRing palette={palette} warnings={warnings} size={196} labels={programme.notation.labels} />
            <div className={styles.ringHandles}>
              <ColourButton label="Start colour" value={s.start} onChange={(start) => setSeries({ start }, 'start')}>
                <span className={styles.handle} style={{ background: oklchToHex(s.start) }}>
                  Start
                </span>
              </ColourButton>
              <ColourButton label="End colour" value={s.end} onChange={(end) => setSeries({ end }, 'end')} align="end">
                <span className={`${styles.handle} ${endUnused ? styles.handleUnused : ''}`} style={{ background: oklchToHex(s.end) }}>
                  End
                </span>
              </ColourButton>
            </div>
          </div>
        ) : (
          <div className={styles.stripRow}>
            <ColourButton label="Start colour" value={s.start} onChange={(start) => setSeries({ start }, 'start')}>
              <span className={styles.handleTall} style={{ background: oklchToHex(s.start) }} aria-hidden />
            </ColourButton>
            <div className={styles.stripGrow}>
              <SeriesStrip palette={palette} warnings={warnings} height={56} labels={programme.notation.labels} />
            </div>
            <ColourButton label="End colour" value={s.end} onChange={(end) => setSeries({ end }, 'end')} align="end">
              <span className={styles.handleTall} style={{ background: oklchToHex(s.end) }} aria-hidden />
            </ColourButton>
          </div>
        )}
        {warnings.length > 0 && (
          <p className={styles.warnText}>
            {warnings.length === 1
              ? `Steps ${warnings[0][0] + 1} and ${warnings[0][1] + 1} are hard to tell apart.`
              : `${warnings.length} pairs of neighbouring steps are hard to tell apart (marked !).`}{' '}
            Spread the start and end further apart.
          </p>
        )}
        {endUnused && <p className={styles.muted}>A closed hue loop goes all the way round, so only the start colour matters.</p>}
      </Section>
      <Section title="Route" hint="What changes between the start and end colours.">
        <div className={styles.routeGrid} role="radiogroup" aria-label="Route">
          {ROUTES.map((r) => (
            <button key={r.value} type="button" role="radio" aria-checked={s.route === r.value} className={`${styles.routeBtn} ${s.route === r.value ? styles.routeOn : ''}`} onClick={() => setSeries({ route: r.value })}>
              <span className={styles.routeStrip}>
                {routeStrips[r.value].map((hex, i) => (
                  <span key={i} style={{ background: hex }} />
                ))}
              </span>
              <span>{r.label}</span>
            </button>
          ))}
        </div>
        <p className={styles.muted}>{route.uses}</p>
        {(s.route === 'hue' || s.route === 'blend') && (
          <div className={styles.inlineRow}>
            <span className={styles.muted}>Hue goes</span>
            <Segmented
              label="Hue direction"
              size="sm"
              value={s.hueDirection}
              onChange={(hueDirection) => setSeries({ hueDirection })}
              options={s.closed ? [{ value: 'shorter', label: 'Clockwise' }, { value: 'longer', label: 'Anticlockwise' }] : [{ value: 'shorter', label: 'The short way' }, { value: 'longer', label: 'The long way' }]}
            />
          </div>
        )}
      </Section>
      <Section title="Shape of the series">
        <Toggle label="Closed loop" hint="The last step joins back to the first, like a colour wheel." checked={s.closed} onChange={(closed) => setSeries({ closed })} />
        <div>
          <div className={styles.subLabel}>Spacing between steps</div>
          <div className={styles.spacingGrid} role="radiogroup" aria-label="Spacing">
            {SPACINGS.map((sp) => (
              <button key={sp.value} type="button" role="radio" aria-checked={s.spacing === sp.value} className={`${styles.spacingBtn} ${s.spacing === sp.value ? styles.routeOn : ''}`} onClick={() => setSeries({ spacing: sp.value })}>
                <CurveThumb spacing={sp.value} />
                <span>{sp.label}</span>
              </button>
            ))}
          </div>
        </div>
      </Section>
      {seriesIssues.length > 0 && (
        <Section title="Check">
          {seriesIssues.map((i) => (
            <p key={i.code} className={styles.warnText}>
              {i.message}
            </p>
          ))}
        </Section>
      )}
    </>
  );
}

// ---- 4. Field size -------------------------------------------------------

function FieldThumb({ programme, size, palette }: { programme: Programme; size: FieldSize; palette?: Palette }) {
  const p = useMemo(() => withFieldSize(programme, size), [programme, size]);
  const outcome = useMemo(() => render(p, defaultRecipe(p)), [p]);
  const hex = useMemo(() => palette?.hex ?? buildSeries(p).map(oklchToHex), [p, palette]);
  const cell = 44 / size;
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden>
      {outcome.map((v, i) => (
        <rect key={i} x={(i % size) * cell} y={Math.floor(i / size) * cell} width={cell - 0.6} height={cell - 0.6} fill={hex[v]} />
      ))}
    </svg>
  );
}

export function FieldPanel({ programme, update, palette }: PanelProps) {
  const size = programme.field.size;
  return (
    <>
      <PanelIntro id="field" />
      <Section title="Frame">
        <div className={styles.fieldGrid} role="radiogroup" aria-label="Field size">
          {FIELD_SIZES.map((n) => {
            const steps = stepsFor(n);
            return (
              <button key={n} type="button" role="radio" aria-checked={size === n} className={`${styles.fieldBtn} ${size === n ? styles.routeOn : ''}`} onClick={() => update((p) => withFieldSize(p, n))}>
                <FieldThumb programme={programme} size={n} palette={n === size ? palette : undefined} />
                <span className={styles.fieldName}>
                  {n}×{n}
                  {n === 8 && <span className={styles.badge}>Carro 64</span>}
                </span>
                <span className={styles.fieldMeta}>
                  {n * n} pieces · {steps} steps × 4
                </span>
              </button>
            );
          })}
        </div>
      </Section>
      <Section title={`The series now has ${stepsFor(size)} steps`} hint="One full series fills each quarter, so the number of steps follows from the field size.">
        <SeriesStrip palette={palette} height={32} stretch />
      </Section>
    </>
  );
}

// ---- 5. Quarters ---------------------------------------------------------

export function QuartersPanel({ programme, palette }: PanelProps) {
  const n = programme.field.size;
  const m = n / 2;
  const steps = stepsFor(n);
  const outcome = useMemo(() => render(programme, defaultRecipe(programme)), [programme]);
  const piece = Math.floor(240 / n) - 2;
  return (
    <>
      <PanelIntro id="quarters" />
      <Section title="How the frame is built">
        <div className={styles.quartersDiagram}>
          <Frame outcome={outcome} programme={{ ...programme, element: { ...programme.element, gap: 2, frameWidth: 6 } }} palette={palette} piecePx={piece} showQuarters animate={false} />
        </div>
        <div className={styles.equation}>
          <span>
            <b>
              {n}×{n}
            </b>
            <small>{n * n} pieces</small>
          </span>
          <span className={styles.eq}>=</span>
          <span>
            <b>4</b>
            <small>quarters</small>
          </span>
          <span className={styles.eq}>×</span>
          <span>
            <b>
              {m}×{m}
            </b>
            <small>{steps} steps</small>
          </span>
        </div>
        <p className={styles.muted}>
          Each quarter holds the whole series once, so every colour appears exactly four times. That’s why the field size fixes the number of steps.
          There’s nothing to set here in this version.
        </p>
      </Section>
    </>
  );
}

// ---- 6. Labels -----------------------------------------------------------

export function LabelsPanel({ programme, update, palette }: PanelProps) {
  const labels = programme.notation.labels;
  return (
    <>
      <PanelIntro id="labels" />
      <Section title="Label style">
        <Segmented
          label="Label style"
          value={labels}
          onChange={(v) => update((p) => ({ ...p, notation: { ...p.notation, labels: v } }))}
          options={[
            { value: 'number', label: '1 2 3' },
            { value: 'letter', label: 'A B C' },
            { value: 'none', label: 'None' },
          ]}
        />
        <SeriesStrip palette={palette} labels={labels} height={40} />
      </Section>
      <Section title="Innovators">
        <Toggle
          label="Show labels to innovators"
          hint="Labels help when describing a recipe, but they can distract from the colour."
          checked={programme.notation.showLabelsToInnovator}
          onChange={(v) => update((p) => ({ ...p, notation: { ...p.notation, showLabelsToInnovator: v } }))}
        />
      </Section>
    </>
  );
}

// ---- 8. Handover ---------------------------------------------------------

export function HandoverPanel({ programme, update, onPreview, canPreview }: PanelProps & { onPreview: () => void; canPreview: boolean }) {
  return (
    <>
      <PanelIntro id="handover" />
      <Section title="Note for innovators" hint="Shown on the programme card when an innovator opens your programme.">
        <textarea
          className={styles.textarea}
          rows={5}
          value={programme.roles.innovatorIntro}
          placeholder="e.g. Try zigzag first, then see what each placement does to it."
          onChange={(e) => update((p) => ({ ...p, roles: { ...p.roles, innovatorIntro: e.target.value } }), 'intro')}
        />
      </Section>
      <Section title="What innovators see">
        <Toggle
          label="Show the size of the space"
          hint="Tells innovators how many recipes their toolbox can reach."
          checked={programme.roles.innovatorCanSeeSpaceSize}
          onChange={(v) => update((p) => ({ ...p, roles: { ...p.roles, innovatorCanSeeSpaceSize: v } }))}
        />
        <ChipRow>
          <Button variant="primary" onClick={onPreview} disabled={!canPreview} title={canPreview ? undefined : 'Fix the issues in Moves first'}>
            <EyeIcon /> Preview as innovator
          </Button>
        </ChipRow>
      </Section>
    </>
  );
}
