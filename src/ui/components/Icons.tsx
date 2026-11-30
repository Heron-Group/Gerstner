import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 16): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
});

export const LockIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);

export const UnlockIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 4.9-.7" />
  </svg>
);

export const CheckIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export const CheckCircleIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="8" cy="8" r="6" fill="currentColor" stroke="none" />
    <path d="M5.3 8.2l1.8 1.8 3.6-3.9" stroke="#fff" strokeWidth={1.6} />
  </svg>
);

export const WarnIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M8 2.2l6 10.6H2z" fill="currentColor" stroke="currentColor" strokeWidth={1} />
    <path d="M8 6.4v3" stroke="#fff" strokeWidth={1.5} />
    <circle cx="8" cy="11.1" r=".55" fill="#fff" stroke="none" />
  </svg>
);

export const ErrorIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="8" cy="8" r="6" fill="currentColor" stroke="none" />
    <path d="M8 4.8v3.8" stroke="#fff" strokeWidth={1.6} />
    <circle cx="8" cy="10.9" r=".7" fill="#fff" stroke="none" />
  </svg>
);

export const UndoIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M5.5 4L2.5 7l3 3" />
    <path d="M2.5 7h7a4 4 0 0 1 0 8H7" />
  </svg>
);

export const RedoIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M10.5 4l3 3-3 3" />
    <path d="M13.5 7h-7a4 4 0 0 0 0 8H9" />
  </svg>
);

export const ImportIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M8 2v8M5 7l3 3 3-3" />
    <path d="M2.5 11v2.5h11V11" />
  </svg>
);

export const ExportIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M8 10V2M5 5l3-3 3 3" />
    <path d="M2.5 11v2.5h11V11" />
  </svg>
);

export const EyeIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z" />
    <circle cx="8" cy="8" r="2" />
  </svg>
);

export const PlusIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M8 3v10M3 8h10" />
  </svg>
);

export const CloseIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

export const DiceIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
    <circle cx="5.5" cy="5.5" r=".8" fill="currentColor" />
    <circle cx="10.5" cy="10.5" r=".8" fill="currentColor" />
    <circle cx="8" cy="8" r=".8" fill="currentColor" />
  </svg>
);

export const CopyIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.3" />
    <path d="M10.5 3.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h.5" />
  </svg>
);

export const GridIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="2.5" y="2.5" width="11" height="11" rx="1" />
    <path d="M8 2.5v11M2.5 8h11" />
  </svg>
);

export const RefreshIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M13 3v3.5H9.5" />
    <path d="M13 6.5A5.2 5.2 0 1 0 13.3 10" />
  </svg>
);

export const DragIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    {[5, 8, 11].map((y) => (
      <g key={y}>
        <circle cx="6" cy={y} r=".7" fill="currentColor" stroke="none" />
        <circle cx="10" cy={y} r=".7" fill="currentColor" stroke="none" />
      </g>
    ))}
  </svg>
);

export const ArrowRightIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);
