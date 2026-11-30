import { describeRecipe, optionsOf, shiftColours, stepsFor, type Outcome, type Programme, type Recipe } from '../../engine';
import { Frame } from '../components/Frame';
import { Artboard, OverlayBar, OverlayToggle, PanCanvas } from '../components/PanCanvas';
import { numbersStyle } from '../designer/DesignerCanvas';
import type { Palette } from '../hooks';
import { shortRecipe } from '../recipeText';
import { useUI, type InnovatorView } from '../uiStore';

export interface HistoryItem {
  recipe: Recipe;
  outcome: Outcome;
  key: string;
}

const VIEWS: { id: InnovatorView; label: string; key: string }[] = [
  { id: 'outcome', label: 'Outcome', key: 'F' },
  { id: 'group', label: 'Group', key: 'G' },
];

export function InnovatorCanvas({ programme, palette, recipe, outcome }: { programme: Programme; palette: Palette; recipe: Recipe; outcome: Outcome }) {
  const view = useUI((s) => s.innovatorView);
  const overlays = useUI((s) => s.overlays);
  const groupStep = useUI((s) => s.groupStep);
  const { set, toggleOverlay } = useUI.getState();
  const labelsAllowed = programme.notation.showLabelsToInnovator;
  const labels = labelsAllowed ? numbersStyle(programme, overlays.numbers) : 'none';
  const layoutKey = `${programme.field.size}:${programme.element.gap}:${programme.element.frameWidth}`;
  const opts = optionsOf(programme.moves.groupStep);
  const step = groupStep !== null && opts.includes(groupStep) ? groupStep : opts[0];
  const steps = stepsFor(programme.field.size);

  return (
    <>
      <OverlayBar views={VIEWS} value={view} onChange={(innovatorView) => set({ innovatorView })}>
        <span className="mr-1 text-ui-sm text-muted">Overlays</span>
        <OverlayToggle
          label="Numbers"
          shortcut="N"
          on={overlays.numbers && labelsAllowed}
          disabled={!labelsAllowed}
          hint={labelsAllowed ? undefined : 'The designer hid labels from innovators'}
          onClick={() => toggleOverlay('numbers')}
        />
        <OverlayToggle label="Quarter guides" shortcut="Q" on={overlays.quarters} onClick={() => toggleOverlay('quarters')} />
      </OverlayBar>
      {view === 'group' ? (
        <PanCanvas fitKey={`igroup:${layoutKey}`}>
          <div className="flex gap-12">
            {Array.from({ length: 8 }, (_, k) => (
              <Artboard key={k} name={`Picture ${k + 1} · ${k === 0 ? 'start' : `+${step * k}`}`}>
                <Frame outcome={shiftColours(outcome, step * k, steps)} programme={programme} palette={palette} labels={labels} quarterGuides={overlays.quarters} />
              </Artboard>
            ))}
          </div>
        </PanCanvas>
      ) : (
        <PanCanvas fitKey={`outcome:${layoutKey}`}>
          <Artboard name={shortRecipe(recipe)} caption={<p className="mt-2 max-w-full text-ui text-muted" style={{ width: 0, minWidth: '100%' }}>{describeRecipe(programme, recipe)}</p>}>
            <Frame outcome={outcome} programme={programme} palette={palette} labels={labels} quarterGuides={overlays.quarters} />
          </Artboard>
        </PanCanvas>
      )}
    </>
  );
}
