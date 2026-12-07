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

export const Plus = ({ size = 15, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M12 5v14M5 12h14" />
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

export const Clock = ({ size = 14, color = 'currentColor' }: P) => (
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

export const Sun = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

export const Moon = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M12 3a6 6 0 009 9 9 9 0 11-9-9z" />
  </svg>
);

export const Monitor = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <rect width="20" height="14" x="2" y="3" rx="2" />
    <path d="M8 21h8M12 17v4" />
  </svg>
);

export const User = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <circle cx="12" cy="8" r="4" />
    <path d="M20 21a8 8 0 00-16 0" />
  </svg>
);

export const LogOut = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
  </svg>
);

export const Inbox = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M22 12h-6l-2 3h-4l-2-3H2" />
    <path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z" />
  </svg>
);

export const Gauge = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M12 14l4-4M3.34 19a10 10 0 1117.32 0" />
  </svg>
);

export const Bot = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M12 8V4H8" />
    <rect width="16" height="12" x="4" y="8" rx="2" />
    <path d="M2 14h2M20 14h2M15 13v2M9 13v2" />
  </svg>
);

export const Calendar = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M8 2v4M16 2v4" />
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18" />
  </svg>
);

export const Download = ({ size = 16, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
  </svg>
);

export const ArrowRight = ({ size = 14, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);

export const Info = ({ size = 15, color = 'currentColor' }: P) => (
  <svg {...base(size)} stroke={color}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4M12 8h.01" />
  </svg>
);
