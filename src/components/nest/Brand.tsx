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

export function Wordmark() {
  return (
    <span className="wordmark">
      <Pin /> Internship Nest
    </span>
  );
}

export function Spark({ className }: { className?: string }) {
  return (
    <svg className={className} width="24" height="30" viewBox="0 0 24 30" aria-hidden="true" fill="currentColor">
      <path d="M12 0c1.8 11 3 13 12 15-9 1.5-10.5 4.7-12 15C10 19.6 9.8 17.5 0 15 9.7 13.6 10 10.7 12 0Z" />
    </svg>
  );
}
