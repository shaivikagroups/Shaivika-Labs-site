const SVG = ({ size = 18, children, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...rest}
  >
    {children}
  </svg>
);

export const IconHome = (p) => (
  <SVG {...p}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5.5 9.7V21h13V9.7" />
    <path d="M10 21v-6h4v6" />
  </SVG>
);

export const IconInfo = (p) => (
  <SVG {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6" />
    <path d="M12 7.5h.01" />
  </SVG>
);

export const IconLabs = (p) => (
  <SVG {...p}>
    <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
    <path d="M4 7l8 4 8-4" />
    <path d="M12 11v10" />
  </SVG>
);

export const IconCompass = (p) => (
  <SVG {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
  </SVG>
);

export const IconFlask = (p) => (
  <SVG {...p}>
    <path d="M9 3h6" />
    <path d="M10 3v5L4.8 17.3A2 2 0 0 0 6.5 20h11a2 2 0 0 0 1.7-2.7L14 8V3" />
    <path d="M7 14h10" />
  </SVG>
);

export const IconBulb = (p) => (
  <SVG {...p}>
    <path d="M9 18h6" />
    <path d="M10 21h4" />
    <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.1.9 1.9v.3h5.4v-.3c0-.8.3-1.4.9-1.9A6 6 0 0 0 12 3Z" />
  </SVG>
);

export const IconStar = (p) => (
  <SVG {...p}>
    <path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7L12 3Z" />
  </SVG>
);

export const IconRoute = (p) => (
  <SVG {...p}>
    <circle cx="6" cy="19" r="2.4" />
    <circle cx="18" cy="5" r="2.4" />
    <path d="M8.4 19h6.1a3 3 0 0 0 0-6H9.5a3 3 0 0 1 0-6h6.1" />
  </SVG>
);

export const IconMail = (p) => (
  <SVG {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="m4 7 8 6 8-6" />
  </SVG>
);

export const IconUsers = (p) => (
  <SVG {...p}>
    <circle cx="9" cy="8" r="3.4" />
    <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
    <path d="M16 5.2a3.4 3.4 0 0 1 0 5.6" />
    <path d="M17.5 14.6a5.5 5.5 0 0 1 3 5.4" />
  </SVG>
);

export const IconGrid = (p) => (
  <SVG {...p}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
  </SVG>
);

export const IconFolder = (p) => (
  <SVG {...p}>
    <path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h3.4l2 2.4h7.6a2 2 0 0 1 2 2v8.1a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.5Z" />
  </SVG>
);

export const IconBox = (p) => (
  <SVG {...p}>
    <path d="M20.5 8 12 3.5 3.5 8v8L12 20.5 20.5 16V8Z" />
    <path d="M3.5 8 12 12.5 20.5 8" />
    <path d="M12 12.5v8" />
  </SVG>
);

export const IconInbox = (p) => (
  <SVG {...p}>
    <path d="M3.5 13.5 6 4.5h12l2.5 9" />
    <path d="M3.5 13.5h5l1 2.5h5l1-2.5h5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19v-5.5Z" />
  </SVG>
);

export const IconShield = (p) => (
  <SVG {...p}>
    <path d="M12 3 5 6v5.5c0 4.6 3 8 7 9.5 4-1.5 7-4.9 7-9.5V6l-7-3Z" />
    <path d="m9 12 2 2 4-4" />
  </SVG>
);

export const IconChart = (p) => (
  <SVG {...p}>
    <path d="M4 20h16" />
    <path d="M7 20v-6" />
    <path d="M12 20V7" />
    <path d="M17 20v-9" />
  </SVG>
);

export const IconSearch = (p) => (
  <SVG {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </SVG>
);

export const IconPlus = (p) => (
  <SVG {...p}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </SVG>
);

export const IconRefresh = (p) => (
  <SVG {...p}>
    <path d="M20 11a8 8 0 1 0-2.5 6" />
    <path d="M20 4.5V11h-6.3" />
  </SVG>
);

export const IconChevronDown = (p) => (
  <SVG {...p}>
    <path d="m6 9.5 6 6 6-6" />
  </SVG>
);

export const IconUpload = (p) => (
  <SVG {...p}>
    <path d="M12 16V4" />
    <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
    <path d="M4 15.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-3.5" />
  </SVG>
);

export const IconDownload = (p) => (
  <SVG {...p}>
    <path d="M12 4v12" />
    <path d="m7.5 11.5 4.5 4.5 4.5-4.5" />
    <path d="M4 15.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-3.5" />
  </SVG>
);

export const IconTrash = (p) => (
  <SVG {...p}>
    <path d="M4.5 7h15" />
    <path d="M9.5 7V4.5h5V7" />
    <path d="M6.5 7l.8 12.2A1.5 1.5 0 0 0 8.8 20.5h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7" />
    <path d="M10.5 11v5.5" />
    <path d="M13.5 11v5.5" />
  </SVG>
);

export const IconCheck = (p) => (
  <SVG {...p}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </SVG>
);

export const IconX = (p) => (
  <SVG {...p}>
    <path d="M6 6l12 12" />
    <path d="M18 6 6 18" />
  </SVG>
);

export const IconArrowRight = (p) => (
  <SVG {...p}>
    <path d="M4.5 12h15" />
    <path d="m14 6.5 5.5 5.5L14 17.5" />
  </SVG>
);

export const IconLogout = (p) => (
  <SVG {...p}>
    <path d="M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14" />
    <path d="M17 8.5 20.5 12 17 15.5" />
    <path d="M10.5 12h10" />
  </SVG>
);

export const IconUser = (p) => (
  <SVG {...p}>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M5 20a7 7 0 0 1 14 0" />
  </SVG>
);

export const IconSparkle = (p) => (
  <SVG {...p}>
    <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
    <path d="M18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" />
  </SVG>
);

export const IconDatabase = (p) => (
  <SVG {...p}>
    <ellipse cx="12" cy="6" rx="7.5" ry="3" />
    <path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6" />
    <path d="M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6" />
  </SVG>
);

export const IconCloud = (p) => (
  <SVG {...p}>
    <path d="M7 18.5h9.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6-1A4 4 0 0 0 7 18.5Z" />
  </SVG>
);

export const IconLink = (p) => (
  <SVG {...p}>
    <path d="M10 13.5a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1.4 1.4" />
    <path d="M14 10.5a4 4 0 0 0-5.7 0L5.5 13.3a4 4 0 0 0 5.7 5.7l1.4-1.4" />
  </SVG>
);

export const IconLock = (p) => (
  <SVG {...p}>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.2" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    <path d="M12 14.5v2.5" />
  </SVG>
);

export const IconClock = (p) => (
  <SVG {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </SVG>
);

export const IconPin = (p) => (
  <SVG {...p}>
    <path d="M12 21s6.5-5.4 6.5-10.5a6.5 6.5 0 0 0-13 0C5.5 15.6 12 21 12 21Z" />
    <circle cx="12" cy="10.3" r="2.4" />
  </SVG>
);
