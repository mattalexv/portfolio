type IconProps = { className?: string };

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className: 'nav-icon',
};

export const ChartIcon = ({ className = 'nav-icon' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M4 20V4" />
    <path d="M4 20h16" />
    <path d="M8 16v-4M12 16V7M16 16v-6M20 16v-2" />
  </svg>
);

export const ScanIcon = ({ className = 'nav-icon' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M4 8V6a2 2 0 0 1 2-2h2M20 8V6a2 2 0 0 0-2-2h-2M4 16v2a2 2 0 0 0 2 2h2M20 16v2a2 2 0 0 1-2 2h-2" />
    <path d="M7 12h10" />
  </svg>
);

export const ListIcon = ({ className = 'nav-icon' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M8 6h12M8 12h12M8 18h12" />
    <path d="M4 6h.01M4 12h.01M4 18h.01" />
  </svg>
);

export const UploadIcon = ({ className = 'dropzone-icon' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 16V4" />
    <path d="M8 8l4-4 4 4" />
    <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
  </svg>
);

export const CameraIcon = ({ className = 'nav-icon' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.7l1.1-2h7.4l1.1 2h1.7A2.5 2.5 0 0 1 21 8.5v9A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z" />
    <circle cx="12" cy="13" r="3.4" />
  </svg>
);

export const DownloadIcon = ({ className = 'nav-icon' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 4v12" />
    <path d="M8 12l4 4 4-4" />
    <path d="M4 18v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1" />
  </svg>
);

export const PlusIcon = ({ className = 'nav-icon' }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
