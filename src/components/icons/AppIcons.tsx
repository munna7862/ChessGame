import React from "react";

export interface IconProps {
  readonly size?: number | undefined;
  readonly className?: string | undefined;
}

const baseSvgProps = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.85,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: className ? `app-icon ${className}` : "app-icon",
  "aria-hidden": true as const,
  focusable: "false" as const,
});

export const SettingsIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </svg>
);

export const ShortcutsIcon: React.FC<IconProps> = ({
  size = 16,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
  </svg>
);

export const InfoIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </svg>
);

export const NewGameIcon: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);

export const UndoIcon: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);

export const FlipBoardIcon: React.FC<IconProps> = ({
  size = 14,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="m7 16-4-4 4-4" />
    <path d="M3 12h18" />
    <path d="m17 8 4 4-4 4" />
  </svg>
);

export const RestartIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const ResignIcon: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M4 21V4" />
    <path d="M4 4h12l-2 4 2 4H4" />
  </svg>
);

export const DrawOfferIcon: React.FC<IconProps> = ({
  size = 15,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 10h8M8 14h8" />
  </svg>
);

export const ImportPgnIcon: React.FC<IconProps> = ({
  size = 14,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M12 3v12" />
    <path d="m8 11 4 4 4-4" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
);

export const ExportPgnIcon: React.FC<IconProps> = ({
  size = 14,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M12 15V3" />
    <path d="m8 7 4-4 4 4" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
);

export const FenIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="M4 12h16M12 4v16" />
  </svg>
);

export const MotionIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
  </svg>
);

export const TrophyIcon: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M6 9H4a2 2 0 0 1-2-2V5h4" />
    <path d="M18 9h2a2 2 0 0 0 2-2V5h-4" />
    <path d="M6 4h12v5a6 6 0 0 1-12 0V4Z" />
    <path d="M12 15v5M8 20h8" />
  </svg>
);

export const HumanPlayerIcon: React.FC<IconProps> = ({
  size = 14,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20a8 8 0 0 1 16 0" />
  </svg>
);

export const EnginePlayerIcon: React.FC<IconProps> = ({
  size = 14,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <rect x="6" y="6" width="12" height="12" rx="2" />
    <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
  </svg>
);

export const WarningIcon: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="m12 3 9 16H3L12 3Z" />
    <path d="M12 10v4" />
    <path d="M12 17h.01" />
  </svg>
);

export const FlagIcon: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M4 21V4" />
    <path d="M4 4h12l-2 4 2 4H4" />
  </svg>
);

export const PaletteIcon: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="9" cy="10" r="1.2" fill="currentColor" />
    <circle cx="13" cy="8.5" r="1.2" fill="currentColor" />
    <circle cx="15.5" cy="12" r="1.2" fill="currentColor" />
    <path d="M12 21a3 3 0 0 1-3-3c0-1 .8-1.8 1.8-1.8h1.4a2.8 2.8 0 0 0 2.8-2.8" />
  </svg>
);

export const SoundMotionIcon: React.FC<IconProps> = ({
  size = 15,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M11 5 6 9H3v6h3l5 4V5Z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
  </svg>
);

export const ChessPawnIcon: React.FC<IconProps> = ({
  size = 15,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <circle cx="12" cy="7" r="3" />
    <path d="M9 11h6l-1 6h-4l-1-6Z" />
    <path d="M7 20h10" />
  </svg>
);

export const BoltIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
  </svg>
);

export const FirstPlyIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M6 5v14" />
    <path d="m18 18-7-6 7-6v12Z" />
  </svg>
);

export const PrevPlyIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="m15 18-6-6 6-6" />
  </svg>
);

export const NextPlyIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export const LastPlyIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M18 5v14" />
    <path d="m6 6 7 6-7 6V6Z" />
  </svg>
);

export const CheckCircleIcon: React.FC<IconProps> = ({
  size = 16,
  className,
}) => (
  <svg {...baseSvgProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseSvgProps(size, className)}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);
