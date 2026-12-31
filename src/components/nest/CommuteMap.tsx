const river = "M358-80C370 34 278 66 278 144C278 234 370 230 336 320S218 385 244 490";
const route = "M84 258H152Q174 258 174 236V210Q174 188 196 188H318C359 188 363 229 401 229H410Q430 229 430 209V173Q430 153 450 153H493";

export function CommuteMap() {
  return (
    <svg
      viewBox="0 0 600 400"
      width="100%"
      height="auto"
      role="img"
      aria-label="Example route from home across the river to a design studio"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="600" height="400" fill="#171c19" />
      <g transform="rotate(-10 300 200)">
        {/* Neighborhood streets and two parks. */}
        <path
          d="M-60 34H660M-60 130H430M-60 188H174M-60 258H266M-60 317H354M-60 374H285
             M15-60V470M84 130V470M174-60V470M238-60V317M355 34V188M430-60V460
             M493-60V288M563-60V288M630-60V470M174 82H660M430 153H660M430 229H660
             M338 288H660M340 348H493M258 410H660M493 288V460"
          stroke="#313a34"
          strokeWidth="6"
        />
        <path
          d="M15 5H174M84-60V34M-60 83H15M128 188V317M84 222H128M15 286H84M49 317V374
             M174 287H238M211 130V188M206 34V82M395-60V34M398 153H430M522 82V153
             M493 190H630M530 229V288M462 229V348M390 288V410M430 378H493M598 153V229"
          stroke="#272f2a"
          strokeWidth="4"
        />
        <path d="M20 39H169V125H20ZM498 293H625V405H498Z" fill="#203a27" />
        <path d="M20 115Q90 115 100 77T169 50M84 125C78 98 43 88 43 39M498 308C575 307 530 383 625 382M573 365 527 405" stroke="#345439" strokeWidth="4" />
        <path d="M-60 412C115 404 209 355 238 258C253 208 241 109 254 81S305-2 306-60M358 410C388 314 470 316 563 266L663 213" stroke="#39413b" strokeWidth="10" />

        {/* The riverbanks interrupt the street grid except at the bridges. */}
        <path d={river} stroke="#1b3022" strokeWidth="82" />
        <path d={river} stroke="#2b4540" strokeWidth="52" />
        <path d={river} stroke="#0d2120" strokeWidth="46" />
        <path d="M220 34H430M174 348H430" stroke="#101612" strokeWidth="17" />
        <path d="M174 34H430M174 348H430" stroke="#3d4840" strokeWidth="10" />
        <path d="M-60 258H174M174 258V188H238M401 229H430V153H660" stroke="#3d4840" strokeWidth="10" />

        <path d={route} stroke="#0a0d0b" strokeWidth="18" />
        <path d={route} stroke="#d7ff3f" strokeWidth="10" />
        <circle cx="84" cy="258" r="18" fill="#f5f7f3" stroke="#0a0d0b" strokeWidth="6" />
        <circle cx="84" cy="258" r="9" fill="#0a0d0b" />
      </g>

      <path d="M482 121C474 111 450 92 450 71a32 32 0 1 1 64 0c0 21-24 40-32 50Z" fill="#ff4d1c" stroke="#0a0d0b" strokeWidth="5" />
      <circle cx="482" cy="71" r="12" fill="#f5f7f3" />
      <g fill="#f5f7f3" stroke="#0a0d0b" strokeWidth="7" paintOrder="stroke" fontFamily="var(--font-hand, cursive)" fontWeight="700" fontSize="34">
        <text x="97" y="347" textAnchor="middle">Home</text>
        <text x="433" y="83" textAnchor="end">Studio</text>
      </g>
    </svg>
  );
}
