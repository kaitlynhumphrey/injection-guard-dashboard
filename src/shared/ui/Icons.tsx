type P = { size?: number; color?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const ShieldCheck = ({ size = 18, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

export const Shield = ({ size = 14, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
  </svg>
);

export const Warning = ({ size = 20, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
    <path d="M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
  </svg>
);

export const Search = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

export const X = ({ size = 14, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={2.5}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const Check = ({ size = 14, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color} strokeWidth={2.5}>
    <path d="M5 12l5 5L20 7" />
  </svg>
);

export const Chat = ({ size = 14, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" />
  </svg>
);

export const Clock =({ size = 14, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const ChevronDown = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);
