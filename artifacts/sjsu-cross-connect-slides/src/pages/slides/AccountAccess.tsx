export default function AccountAccess() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text">
      <div className="absolute right-0 top-0 h-full w-[38vw] bg-[#173f35]" />
      <h1 className="serif-display absolute left-[7vw] top-[8vh] text-[4.3vw] font-medium leading-[1.05]">Account access</h1>
      <div className="absolute left-[7vw] top-[29vh] w-[51vw]">
        <ul className="grid gap-[5.5vh]">
          <li className="flex gap-[1.2vw] text-[2.15vw] leading-[1.36] text-text">
            <span className="mt-[1vh] h-[.8vw] w-[.8vw] shrink-0 bg-[#d77b62]" />
            <span>Sign up with an SJSU email and password, then verify with a six-digit email code</span>
          </li>
          <li className="flex gap-[1.2vw] text-[2.15vw] leading-[1.36] text-text">
            <span className="mt-[1vh] h-[.8vw] w-[.8vw] shrink-0 bg-[#d77b62]" />
            <span>Sign in with a password followed by a six-digit one-time code</span>
          </li>
          <li className="flex gap-[1.2vw] text-[2.15vw] leading-[1.36] text-text">
            <span className="mt-[1vh] h-[.8vw] w-[.8vw] shrink-0 bg-[#d77b62]" />
            <span>Create or edit a directory profile from the account menu</span>
          </li>
        </ul>
      </div>
      <div className="absolute right-[4.8vw] top-[18vh] h-[65vh] w-[28vw]">
        <svg viewBox="0 0 540 720" className="h-full w-full" fill="none" aria-hidden="true">
          <path d="M276 94V188M276 321V397M276 516V596" stroke="#d7e57d" strokeOpacity=".7" strokeWidth="3" />
          <circle cx="276" cy="179" r="8" fill="#d7e57d" />
          <circle cx="276" cy="390" r="8" fill="#d7e57d" />
          <circle cx="276" cy="588" r="8" fill="#d7e57d" />
          <rect x="100" y="34" width="352" height="148" rx="5" fill="#fffef9" />
          <rect x="137" y="77" width="51" height="51" rx="25.5" fill="#d7e57d" />
          <path d="M161 94V111M152 102.5H170" stroke="#235b4c" strokeWidth="3" strokeLinecap="round" />
          <rect x="210" y="82" width="182" height="10" rx="5" fill="#235b4c" />
          <rect x="210" y="104" width="145" height="7" rx="3.5" fill="#d9ddd3" />
          <rect x="137" y="143" width="278" height="18" rx="3" fill="#e4ede5" />
          <rect x="100" y="234" width="352" height="153" rx="5" fill="#235b4c" />
          <rect x="137" y="277" width="51" height="51" rx="25.5" fill="#d77b62" />
          <path d="M151 302H174M162.5 291V313" stroke="#fffef9" strokeWidth="3" strokeLinecap="round" />
          <rect x="210" y="283" width="182" height="10" rx="5" fill="#d7e57d" />
          <rect x="210" y="305" width="145" height="7" rx="3.5" fill="#a8b9ae" />
          <rect x="137" y="343" width="278" height="18" rx="3" fill="#173f35" />
          <rect x="100" y="439" width="352" height="149" rx="5" fill="#e4ede5" />
          <circle cx="162" cy="491" r="25" fill="#d7e57d" />
          <path d="M150 491L159 500L176 482" stroke="#235b4c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="210" y="475" width="182" height="10" rx="5" fill="#235b4c" />
          <rect x="210" y="497" width="145" height="7" rx="3.5" fill="#9aa79f" />
          <rect x="137" y="544" width="278" height="18" rx="3" fill="#fffef9" />
          <path d="M65 129H100M452 309H485M65 513H100" stroke="#d7e57d" strokeOpacity=".52" strokeWidth="2" />
          <circle cx="65" cy="129" r="5" fill="#d7e57d" />
          <circle cx="485" cy="309" r="5" fill="#d7e57d" />
          <circle cx="65" cy="513" r="5" fill="#d7e57d" />
        </svg>
      </div>
      <div className="absolute bottom-[7vh] left-[7vw] h-[.4vh] w-[21vw] bg-primary" />
    </div>
  );
}
