/**
 * Small 16px line icons, drawn inline so there's no icon-library dependency.
 * They inherit colour from the surrounding text (currentColor).
 * Style follows the IEC Lab: 16px, stroke 1.25, round caps and joins.
 */
import type { SVGProps } from 'react';

function Icon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    />
  );
}

// ---- From the IEC Lab ------------------------------------------------------

export const ResetIcon = () => (
  <Icon>
    <path d="M3 8a5 5 0 1 0 1.5-3.5" />
    <path d="M3 2.5v3h3" />
  </Icon>
);

export const UndoIcon = () => (
  <Icon>
    <path d="M4.5 6.5h5a3 3 0 0 1 0 6H7" />
    <path d="M7 3.5l-3 3 3 3" />
  </Icon>
);

export const RedoIcon = () => (
  <Icon>
    <path d="M11.5 6.5h-5a3 3 0 0 0 0 6H9" />
    <path d="M9 3.5l3 3-3 3" />
  </Icon>
);

export const ExportIcon = () => (
  <Icon>
    <path d="M8 2.5v8" />
    <path d="M5 5.5l3-3 3 3" />
    <path d="M3 10.5v2.5h10v-2.5" />
  </Icon>
);

export const SunIcon = () => (
  <Icon>
    <circle cx={8} cy={8} r={2.75} />
    <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
  </Icon>
);

export const MoonIcon = () => (
  <Icon>
    <path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z" />
  </Icon>
);

export const ChevronDownIcon = () => (
  <Icon width={12} height={12}>
    <path d="M4.5 6.5l3.5 3.5 3.5-3.5" />
  </Icon>
);

export const ChevronUpIcon = () => (
  <Icon width={12} height={12}>
    <path d="M4.5 9.5l3.5-3.5 3.5 3.5" />
  </Icon>
);

// ---- App mark --------------------------------------------------------------

/** A 2×2 grid of squares: four quarters, one series each. */
export const LogoMark = () => (
  <Icon>
    <rect x={2.5} y={2.5} width={4.5} height={4.5} rx={0.5} fill="currentColor" />
    <rect x={9} y={2.5} width={4.5} height={4.5} rx={0.5} />
    <rect x={2.5} y={9} width={4.5} height={4.5} rx={0.5} />
    <rect x={9} y={9} width={4.5} height={4.5} rx={0.5} fill="currentColor" />
  </Icon>
);

// ---- Toolbar and general ---------------------------------------------------

/** The digit 1 in a square: show step numbers on the pieces. */
export const NumbersIcon = () => (
  <Icon>
    <rect x={2.5} y={2.5} width={11} height={11} rx={1.5} />
    <path d="M7 6l1.5-1v6M7 11h3" />
  </Icon>
);

/** Several frames in a row: the group view. */
export const GroupIcon = () => (
  <Icon>
    <rect x={1.5} y={5} width={4} height={6} rx={0.75} />
    <rect x={6} y={5} width={4} height={6} rx={0.75} />
    <rect x={10.5} y={5} width={4} height={6} rx={0.75} />
  </Icon>
);

export const LockIcon = () => (
  <Icon width={12} height={12}>
    <rect x={3.5} y={7} width={9} height={6.5} rx={1} />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </Icon>
);

export const PlusIcon = () => (
  <Icon width={12} height={12}>
    <path d="M8 3.5v9M3.5 8h9" />
  </Icon>
);

export const CopyIcon = () => (
  <Icon width={12} height={12}>
    <rect x={5.5} y={5.5} width={8} height={8} rx={1} />
    <path d="M10.5 3.5v-.5a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5" />
  </Icon>
);

export const DiceIcon = () => (
  <Icon width={12} height={12}>
    <rect x={2.5} y={2.5} width={11} height={11} rx={2} />
    <circle cx={5.5} cy={5.5} r={0.6} fill="currentColor" />
    <circle cx={8} cy={8} r={0.6} fill="currentColor" />
    <circle cx={10.5} cy={10.5} r={0.6} fill="currentColor" />
  </Icon>
);

// ---- One per condition -----------------------------------------------------

/** A single square piece. */
export const PiecesIcon = () => (
  <Icon>
    <rect x={3.5} y={3.5} width={9} height={9} rx={0.75} />
  </Icon>
);

/** One property picked out of several. */
export const VariableIcon = () => (
  <Icon>
    <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" strokeOpacity={0.4} />
    <circle cx={10} cy={8} r={1.75} fill="currentColor" />
  </Icon>
);

/** A row of steps. */
export const SeriesIcon = () => (
  <Icon>
    <rect x={1.5} y={5.5} width={13} height={5} rx={0.75} />
    <path d="M4.75 5.5v5M8 5.5v5M11.25 5.5v5" />
  </Icon>
);

/** A 3×3 field. */
export const FieldIcon = () => (
  <Icon>
    <rect x={2.5} y={2.5} width={11} height={11} rx={0.75} />
    <path d="M6.2 2.5v11M9.8 2.5v11M2.5 6.2h11M2.5 9.8h11" />
  </Icon>
);

/** A frame cut into four. */
export const QuartersIcon = () => (
  <Icon>
    <rect x={2.5} y={2.5} width={11} height={11} rx={0.75} />
    <path d="M8 2.5v11M2.5 8h11" />
  </Icon>
);

/** A tag. */
export const LabelsIcon = () => (
  <Icon>
    <path d="M2.5 8.5V3a.5.5 0 0 1 .5-.5h5.5l5 5-6 6z" />
    <circle cx={5.5} cy={5.5} r={0.9} />
  </Icon>
);

/** A toolbox. */
export const MovesIcon = () => (
  <Icon>
    <rect x={2} y={5.5} width={12} height={7.5} rx={1} />
    <path d="M6 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M2 9h12" />
  </Icon>
);

/** A path folding through a quarter. */
export const PlacementIcon = () => (
  <Icon>
    <path d="M3.5 3.5h9v3h-9v3h9v3h-9" />
  </Icon>
);

/** Four quarters turning: a pinwheel. */
export const CombineIcon = () => (
  <Icon>
    <path d="M8 8V2.5h3.5zM8 8h5.5v3.5zM8 8v5.5H4.5zM8 8H2.5V4.5z" />
  </Icon>
);

/** Two crossing arrows: chance. */
export const ChanceIcon = () => (
  <Icon>
    <path d="M2.5 4.5h2.5l6 7h2.5M2.5 11.5h2.5l6-7h2.5" />
    <path d="M12 3l1.5 1.5L12 6M12 10l1.5 1.5L12 13" />
  </Icon>
);

/** Frames stepping along. */
export const GroupStepIcon = GroupIcon;

/** Handing something over: an arrow into a frame. */
export const HandoverIcon = () => (
  <Icon>
    <path d="M9.5 3.5h3a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-3" />
    <path d="M2.5 8h7M7 5.5L9.5 8 7 10.5" />
  </Icon>
);

// ---- One per series move ---------------------------------------------------

export const ReverseGlyph = () => (
  <Icon>
    <path d="M2.5 5.5h11M11 3l2.5 2.5L11 8" />
    <path d="M13.5 10.5h-11M5 8l-2.5 2.5L5 13" />
  </Icon>
);

export const SwapGlyph = () => (
  <Icon>
    <path d="M4 12V5M2 7l2-2 2 2" />
    <path d="M12 4v7M10 9l2 2 2-2" />
  </Icon>
);

export const ShiftGlyph = () => (
  <Icon>
    <path d="M2.5 8h10M10 5.5L12.5 8 10 10.5" />
    <path d="M13.5 4v8" />
  </Icon>
);

export const ZigzagGlyph = () => (
  <Icon>
    <path d="M1.5 11l3-6 3.5 6 3.5-6 3 6" />
  </Icon>
);

export const InterleaveGlyph = () => (
  <Icon>
    <path d="M2.5 4.5h4l3 7h4M2.5 11.5h4l3-7h4" />
  </Icon>
);
