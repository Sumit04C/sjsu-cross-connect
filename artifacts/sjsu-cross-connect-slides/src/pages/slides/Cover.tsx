export default function Cover() {
  return (
    <div className="w-screen h-screen overflow-hidden relative cover-grain flex bg-[#173f35] text-[#fffef9]">
      <div className="relative z-10 flex h-full w-[52vw] flex-col justify-center pl-[7vw] pr-[2vw]">
        <h1 className="serif-display max-w-[45vw] text-[6.5vw] font-medium leading-[.98] text-[#fffef9]">
          SJSU Cross Connect
        </h1>
        <p className="sans-body mt-[2.4vh] max-w-[39vw] text-[2vw] leading-[1.35] text-[#d7e57d]">
          A student discovery prototype for San José State.
        </p>
      </div>
      <div className="absolute right-[2.5vw] top-[8vh] h-[84vh] w-[48vw]">
        <svg viewBox="0 0 920 900" className="h-full w-full" fill="none" aria-hidden="true">
          <path d="M115 205C255 245 254 373 398 390C548 408 565 245 745 248" stroke="#9fb79c" strokeOpacity=".44" strokeWidth="2" />
          <path d="M130 590C274 558 273 435 398 390C540 338 590 538 778 588" stroke="#9fb79c" strokeOpacity=".42" strokeWidth="2" />
          <path d="M397 390C415 535 530 695 698 735" stroke="#d7e57d" strokeOpacity=".7" strokeWidth="2" />
          <path d="M397 390C340 250 349 145 402 83" stroke="#9fb79c" strokeOpacity=".34" strokeWidth="2" />
          <path d="M130 590C228 696 319 748 420 757" stroke="#9fb79c" strokeOpacity=".34" strokeWidth="2" />
          <path d="M745 248C806 333 813 422 778 588" stroke="#9fb79c" strokeOpacity=".34" strokeWidth="2" />
          <circle cx="397" cy="390" r="20" fill="#d7e57d" />
          <circle cx="397" cy="390" r="36" stroke="#d7e57d" strokeOpacity=".33" strokeWidth="1.5" />
          <circle cx="130" cy="590" r="9" fill="#d77b62" />
          <circle cx="745" cy="248" r="9" fill="#d77b62" />
          <circle cx="698" cy="735" r="8" fill="#d7e57d" />
          <circle cx="402" cy="83" r="8" fill="#d7e57d" />
          <circle cx="778" cy="588" r="8" fill="#d7e57d" />
          <circle cx="420" cy="757" r="8" fill="#d7e57d" />
          <g transform="rotate(-8 160 126)">
            <rect x="61" y="83" width="205" height="110" rx="3" fill="#fffef9" />
            <circle cx="101" cy="125" r="18" fill="#d7e57d" />
            <rect x="132" y="111" width="92" height="8" rx="4" fill="#235b4c" opacity=".88" />
            <rect x="132" y="129" width="68" height="6" rx="3" fill="#65736d" opacity=".5" />
            <rect x="87" y="160" width="128" height="12" rx="6" fill="#e4ede5" />
          </g>
          <g transform="rotate(7 754 146)">
            <rect x="645" y="97" width="210" height="111" rx="3" fill="#e4ede5" />
            <circle cx="686" cy="140" r="18" fill="#d77b62" />
            <rect x="719" y="126" width="92" height="8" rx="4" fill="#235b4c" opacity=".88" />
            <rect x="719" y="144" width="68" height="6" rx="3" fill="#65736d" opacity=".56" />
            <rect x="674" y="175" width="145" height="12" rx="6" fill="#fffef9" />
          </g>
          <g transform="rotate(5 124 683)">
            <rect x="38" y="630" width="210" height="112" rx="3" fill="#e4ede5" />
            <circle cx="80" cy="673" r="18" fill="#d7e57d" />
            <rect x="113" y="659" width="94" height="8" rx="4" fill="#235b4c" opacity=".88" />
            <rect x="113" y="677" width="62" height="6" rx="3" fill="#65736d" opacity=".55" />
            <rect x="68" y="710" width="139" height="12" rx="6" fill="#fffef9" />
          </g>
          <g transform="rotate(-6 790 680)">
            <rect x="682" y="625" width="208" height="112" rx="3" fill="#fffef9" />
            <circle cx="723" cy="668" r="18" fill="#d77b62" />
            <rect x="756" y="654" width="94" height="8" rx="4" fill="#235b4c" opacity=".88" />
            <rect x="756" y="672" width="67" height="6" rx="3" fill="#65736d" opacity=".55" />
            <rect x="710" y="705" width="140" height="12" rx="6" fill="#e4ede5" />
          </g>
          <g transform="rotate(-3 473 807)">
            <rect x="371" y="775" width="205" height="95" rx="3" fill="#d7e57d" />
            <circle cx="412" cy="812" r="16" fill="#235b4c" />
            <rect x="441" y="801" width="91" height="7" rx="3.5" fill="#173f35" opacity=".82" />
            <rect x="441" y="818" width="66" height="6" rx="3" fill="#65736d" opacity=".66" />
            <rect x="402" y="842" width="130" height="10" rx="5" fill="#fffef9" opacity=".75" />
          </g>
          <g transform="rotate(5 502 289)">
            <rect x="448" y="263" width="120" height="54" rx="27" fill="#d7e57d" />
            <path d="M478 290H537M478 302H518" stroke="#235b4c" strokeOpacity=".78" strokeWidth="4" strokeLinecap="round" />
          </g>
        </svg>
      </div>
      <div className="absolute bottom-0 left-0 h-[1.2vh] w-[38vw] bg-[#d7e57d]" />
      <div className="absolute bottom-0 left-[38vw] h-[1.2vh] w-[10vw] bg-[#d77b62]" />
    </div>
  );
}
