export function Pin({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2C7.86 2 4.5 5.36 4.5 9.5c0 5.25 6.18 11.28 6.98 12.02a.78.78 0 0 0 1.04 0C13.32 20.78 19.5 14.75 19.5 9.5 19.5 5.36 16.14 2 12 2z"
        fill="var(--orange)"
      />
      <circle cx="12" cy="9.5" r="3.1" fill="var(--paper)" />
    </svg>
  );
}

export function Check() {
  return (
    <svg className="check" width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 8.8l3.4 3.2L13.5 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// The red pen stroke from the video, under a phrase.
export function Underlined({ children }: { children: React.ReactNode }) {
  return (
    <span className="penned">
      {children}
      <svg viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 5.5C40 2.5 120 2 198 4" fill="none" stroke="var(--orange)" strokeWidth="2.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}
