import type { ReactNode } from "react";

function Flag({ children }: { children: ReactNode }) {
  return (
    <svg className="country-flag" viewBox="0 0 24 16" role="img" aria-hidden="true">
      {children}
    </svg>
  );
}

const flags: Record<string, ReactNode> = {
  IR: (
    <Flag>
      <rect width="24" height="5.34" fill="#239f40" />
      <rect y="5.33" width="24" height="5.34" fill="#ffffff" />
      <rect y="10.66" width="24" height="5.34" fill="#da0000" />
      <circle cx="12" cy="8" r="1.15" fill="#da0000" />
    </Flag>
  ),
  US: (
    <Flag>
      <rect width="24" height="16" fill="#ffffff" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} y={i * 2.286} width="24" height="1.14" fill="#b22234" />
      ))}
      <rect width="10" height="8.6" fill="#3c3b6e" />
      {[1.6, 3.4, 5.2, 7].map((y) => (
        <g key={y} fill="#ffffff">
          <circle cx="2" cy={y} r="0.55" />
          <circle cx="4.5" cy={y} r="0.55" />
          <circle cx="7" cy={y} r="0.55" />
        </g>
      ))}
    </Flag>
  ),
  GB: (
    <Flag>
      <rect width="24" height="16" fill="#012169" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#ffffff" strokeWidth="3.2" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#c8102e" strokeWidth="1.6" />
      <path d="M12 0 V16 M0 8 H24" stroke="#ffffff" strokeWidth="5" />
      <path d="M12 0 V16 M0 8 H24" stroke="#c8102e" strokeWidth="3" />
    </Flag>
  ),
  DE: (
    <Flag>
      <rect width="24" height="5.34" fill="#000000" />
      <rect y="5.33" width="24" height="5.34" fill="#dd0000" />
      <rect y="10.66" width="24" height="5.34" fill="#ffce00" />
    </Flag>
  ),
  FR: (
    <Flag>
      <rect width="8" height="16" fill="#002654" />
      <rect x="8" width="8" height="16" fill="#ffffff" />
      <rect x="16" width="8" height="16" fill="#ed2939" />
    </Flag>
  ),
  NL: (
    <Flag>
      <rect width="24" height="5.34" fill="#ae1c28" />
      <rect y="5.33" width="24" height="5.34" fill="#ffffff" />
      <rect y="10.66" width="24" height="5.34" fill="#21468b" />
    </Flag>
  ),
  CA: (
    <Flag>
      <rect width="24" height="16" fill="#ffffff" />
      <rect width="6" height="16" fill="#d80621" />
      <rect x="18" width="6" height="16" fill="#d80621" />
      <path d="M12 4l1 3 2-1-1 3 2 2-3 .5.5 2.5-1.5-1-1.5 1 .5-2.5-3-.5 2-2-1-3 2 1z" fill="#d80621" />
    </Flag>
  ),
  SE: (
    <Flag>
      <rect width="24" height="16" fill="#006aa7" />
      <rect x="7" width="3.5" height="16" fill="#fecc00" />
      <rect y="6.25" width="24" height="3.5" fill="#fecc00" />
    </Flag>
  ),
  NO: (
    <Flag>
      <rect width="24" height="16" fill="#ba0c2f" />
      <rect x="7" width="4" height="16" fill="#ffffff" />
      <rect y="6" width="24" height="4" fill="#ffffff" />
      <rect x="8" width="2" height="16" fill="#00205b" />
      <rect y="7" width="24" height="2" fill="#00205b" />
    </Flag>
  ),
  DK: (
    <Flag>
      <rect width="24" height="16" fill="#c60c30" />
      <rect x="7" width="3.5" height="16" fill="#ffffff" />
      <rect y="6.25" width="24" height="3.5" fill="#ffffff" />
    </Flag>
  ),
  FI: (
    <Flag>
      <rect width="24" height="16" fill="#ffffff" />
      <rect x="7" width="3.5" height="16" fill="#003580" />
      <rect y="6.25" width="24" height="3.5" fill="#003580" />
    </Flag>
  ),
  JP: (
    <Flag>
      <rect width="24" height="16" fill="#ffffff" />
      <circle cx="12" cy="8" r="4.5" fill="#bc002d" />
    </Flag>
  ),
  SG: (
    <Flag>
      <rect width="24" height="16" fill="#ffffff" />
      <rect width="24" height="8" fill="#ed2939" />
      <circle cx="5.8" cy="4" r="2.6" fill="#ffffff" />
      <circle cx="6.8" cy="4" r="2.2" fill="#ed2939" />
      <g fill="#ffffff">
        <circle cx="9" cy="2.5" r="0.45" />
        <circle cx="10.2" cy="3.5" r="0.45" />
        <circle cx="9.6" cy="5" r="0.45" />
        <circle cx="8" cy="5.3" r="0.45" />
        <circle cx="7.4" cy="3.2" r="0.45" />
      </g>
    </Flag>
  ),
  AU: (
    <Flag>
      <rect width="24" height="16" fill="#012169" />
      <rect width="12" height="8" fill="#012169" />
      <path d="M0 0 L12 8 M12 0 L0 8" stroke="#ffffff" strokeWidth="1.6" />
      <path d="M6 0 V8 M0 4 H12" stroke="#ffffff" strokeWidth="2.4" />
      <path d="M6 0 V8 M0 4 H12" stroke="#c8102e" strokeWidth="1.4" />
      <circle cx="18" cy="4" r="1" fill="#ffffff" />
      <circle cx="18" cy="12.5" r="1" fill="#ffffff" />
      <circle cx="21.5" cy="8" r="1" fill="#ffffff" />
      <circle cx="14.5" cy="8" r="1" fill="#ffffff" />
      <circle cx="18" cy="8" r="1.4" fill="#ffffff" />
    </Flag>
  ),
  TR: (
    <Flag>
      <rect width="24" height="16" fill="#e30a17" />
      <circle cx="9" cy="8" r="3.4" fill="#ffffff" />
      <circle cx="10.2" cy="8" r="2.7" fill="#e30a17" />
      <path d="M15.5 6.6l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z" fill="#ffffff" />
    </Flag>
  ),
  AE: (
    <Flag>
      <rect width="24" height="5.34" fill="#00732f" />
      <rect y="5.33" width="24" height="5.34" fill="#ffffff" />
      <rect y="10.66" width="24" height="5.34" fill="#000000" />
      <rect width="6" height="16" fill="#ff0000" />
    </Flag>
  ),
  RU: (
    <Flag>
      <rect width="24" height="5.34" fill="#ffffff" />
      <rect y="5.33" width="24" height="5.34" fill="#0039a6" />
      <rect y="10.66" width="24" height="5.34" fill="#d52b1e" />
    </Flag>
  ),
  BR: (
    <Flag>
      <rect width="24" height="16" fill="#009c3b" />
      <path d="M12 1.6 L22 8 L12 14.4 L2 8 Z" fill="#ffdf00" />
      <circle cx="12" cy="8" r="3.3" fill="#002776" />
      <path d="M8.9 7.2 Q12 6.2 15.1 7.9" stroke="#ffffff" strokeWidth="0.7" fill="none" />
    </Flag>
  ),
  IN: (
    <Flag>
      <rect width="24" height="5.34" fill="#ff9933" />
      <rect y="5.33" width="24" height="5.34" fill="#ffffff" />
      <rect y="10.66" width="24" height="5.34" fill="#138808" />
      <circle cx="12" cy="8" r="1.7" fill="none" stroke="#000080" strokeWidth="0.6" />
      <circle cx="12" cy="8" r="0.45" fill="#000080" />
    </Flag>
  ),
  CH: (
    <Flag>
      <rect width="24" height="16" fill="#d52b1e" />
      <rect x="10.5" y="3.5" width="3" height="9" fill="#ffffff" />
      <rect x="7.5" y="6.5" width="9" height="3" fill="#ffffff" />
    </Flag>
  ),
  AT: (
    <Flag>
      <rect width="24" height="5.34" fill="#ed2939" />
      <rect y="5.33" width="24" height="5.34" fill="#ffffff" />
      <rect y="10.66" width="24" height="5.34" fill="#ed2939" />
    </Flag>
  ),
  IT: (
    <Flag>
      <rect width="8" height="16" fill="#008c45" />
      <rect x="8" width="8" height="16" fill="#f4f9ff" />
      <rect x="16" width="8" height="16" fill="#cd212a" />
    </Flag>
  ),
  ES: (
    <Flag>
      <rect width="24" height="4" fill="#aa151b" />
      <rect y="4" width="24" height="8" fill="#f1bf00" />
      <rect y="12" width="24" height="4" fill="#aa151b" />
    </Flag>
  ),
  PL: (
    <Flag>
      <rect width="24" height="8" fill="#ffffff" />
      <rect y="8" width="24" height="8" fill="#dc143c" />
    </Flag>
  ),
  UA: (
    <Flag>
      <rect width="24" height="8" fill="#0057b7" />
      <rect y="8" width="24" height="8" fill="#ffd700" />
    </Flag>
  ),
  CN: (
    <Flag>
      <rect width="24" height="16" fill="#de2910" />
      <path d="M4.5 2.5l.8 1.7 1.8.2-1.4 1.2.4 1.8-1.6-1-1.6 1 .4-1.8-1.4-1.2 1.8-.2z" fill="#ffde00" />
      <g fill="#ffde00">
        <circle cx="8.6" cy="2.4" r="0.5" />
        <circle cx="10.1" cy="4.2" r="0.5" />
        <circle cx="10.1" cy="6.8" r="0.5" />
        <circle cx="8.6" cy="8.6" r="0.5" />
      </g>
    </Flag>
  ),
  KR: (
    <Flag>
      <rect width="24" height="16" fill="#ffffff" />
      <circle cx="12" cy="8" r="3.6" fill="#cd2e3a" />
      <path d="M12 4.4a3.6 3.6 0 0 1 0 7.2 1.8 1.8 0 0 0 0-3.6 1.8 1.8 0 0 1 0-3.6z" fill="#0047a0" />
    </Flag>
  ),
  AZ: (
    <Flag>
      <rect width="24" height="5.34" fill="#00b5e2" />
      <rect y="5.33" width="24" height="5.34" fill="#ef3340" />
      <rect y="10.66" width="24" height="5.34" fill="#509e2f" />
      <circle cx="11.4" cy="8" r="1.8" fill="#ffffff" />
      <circle cx="12.3" cy="8" r="1.5" fill="#ef3340" />
    </Flag>
  ),
  QA: (
    <Flag>
      <rect width="24" height="16" fill="#ffffff" />
      <rect x="7" width="17" height="16" fill="#8a1538" />
      <path d="M7 0l-1.8 1 1.8 1-1.8 1 1.8 1-1.8 1 1.8 1-1.8 1 1.8 1-1.8 1 1.8 1-1.8 1 1.8 1-1.8 1 1.8 1-1.8 1 1.8 1-1.8 1 1.8 1z" fill="#8a1538" />
    </Flag>
  ),
  SA: (
    <Flag>
      <rect width="24" height="16" fill="#006c35" />
      <rect x="7" y="6.4" width="10" height="0.9" fill="#ffffff" />
      <rect x="6" y="9" width="12" height="0.9" fill="#ffffff" />
    </Flag>
  ),
  IQ: (
    <Flag>
      <rect width="24" height="5.34" fill="#ce1126" />
      <rect y="5.33" width="24" height="5.34" fill="#ffffff" />
      <rect y="10.66" width="24" height="5.34" fill="#000000" />
      <rect x="9" y="6.4" width="6" height="1.5" fill="#007a3d" />
    </Flag>
  ),
  GE: (
    <Flag>
      <rect width="24" height="16" fill="#ffffff" />
      <rect x="10.5" width="3" height="16" fill="#ff0000" />
      <rect y="6.5" width="24" height="3" fill="#ff0000" />
      <g fill="#ff0000">
        <rect x="3" y="2" width="1" height="3" />
        <rect x="2" y="3" width="3" height="1" />
        <rect x="20" y="2" width="1" height="3" />
        <rect x="19" y="3" width="3" height="1" />
        <rect x="3" y="11" width="1" height="3" />
        <rect x="2" y="12" width="3" height="1" />
        <rect x="20" y="11" width="1" height="3" />
        <rect x="19" y="12" width="3" height="1" />
      </g>
    </Flag>
  ),
  AM: (
    <Flag>
      <rect width="24" height="5.34" fill="#d90012" />
      <rect y="5.33" width="24" height="5.34" fill="#0033a0" />
      <rect y="10.66" width="24" height="5.34" fill="#f2a800" />
    </Flag>
  ),
};

export function CountryFlag({ code }: { code?: string }) {
  const key = (code ?? "").toUpperCase();
  const flag = flags[key];
  if (!flag) {
    return <span className="country-flag country-flag--fallback">{key || "?"}</span>;
  }
  return flag;
}
