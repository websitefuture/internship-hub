import { Pin } from "./Brand";

export function Neighborhood({ onExample }: { onExample: () => void }) {
  return (
    <div className="neighborhood">
      <div className="city-plan" />
      <div className="trip">
        <svg className="trail" aria-hidden="true" viewBox="0 0 1000 210" preserveAspectRatio="none" fill="none">
          <path d="M0 68C107 83 152 173 303 164C443 155 514 67 453 62C391 57 430 181 619 143C753 116 839 19 1000 31" />
          {/* A wider loop for the shorter distance between the markers on phones. */}
          <path d="M0 68C160 78 189 181 376 155C493 139 575 66 454 62C319 57 410 199 651 140C817 99 829 40 1000 31" />
        </svg>
        <div className="origin" aria-hidden="true">
          <svg viewBox="0 0 88 86" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 39 41 9q3-3 6 0l14 13v-8h10v17l10 9-6 7-5-3v29H18V44l-4 3Z" fill="var(--paper)" stroke="#f5f7f3" strokeWidth="8"/>
            <path d="M18 38 44 16l26 22v35H18Z" fill="#f5f7f3" stroke="var(--paper)" strokeWidth="4"/>
            <path d="M61 25V13h10v20" fill="var(--orange)" stroke="var(--paper)" strokeWidth="4"/>
            <path d="M8 39 41 9q3-3 6 0l34 31-7 8-30-27-30 26Z" fill="var(--lime)" stroke="var(--paper)" strokeWidth="4"/>
            <path d="M28 73V50h14v23M51 48h10v11H51Z" fill="var(--paper)" stroke="var(--paper)" strokeWidth="3"/>
            <path d="M38 63h.1" strokeWidth="3" stroke="#f5f7f3"/>
          </svg>
          <span />
        </div>
        <button type="button" className="destination" aria-controls="how" onClick={onExample}>
          <span className="sample-prompt">
            See an example
            <svg aria-hidden="true" viewBox="0 0 60 31" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 11Q32 -4 55 23M52 9Q52 15 56 24L39 24" />
            </svg>
          </span>
          <span className="end-pin" aria-hidden="true">
            <Pin size={100} />
            <svg viewBox="0 0 49 44" fill="var(--orange)">
              <path d="M4 25 10 4c2-7 8-4 6 1L6 26Zm9 5L36 7c5-4 9 2 4 5L15 32Zm7 8 24-6c6-1 6 6 0 6l-23 3Z"/>
            </svg>
          </span>
        </button>
      </div>
    </div>
  );
}
