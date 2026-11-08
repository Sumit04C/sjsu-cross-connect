export default function AiMatchSuggestions() {
  return (
    <div className="w-screen h-screen overflow-hidden relative paper-grain bg-bg text-text">
      <div className="absolute left-0 top-0 h-full w-[1.2vw] bg-[#d77b62]" />
      <h1 className="serif-display absolute left-[7vw] top-[8vh] text-[4.3vw] font-medium leading-[1.05]">AI match suggestions</h1>
      <div className="absolute left-[7vw] top-[27vh] w-[47vw]">
        <ul className="grid gap-[3.8vh]">
          <li className="flex gap-[1.1vw] text-[2vw] leading-[1.32] text-text">
            <span className="mt-[.9vh] h-[.72vw] w-[.72vw] shrink-0 bg-primary" />
            <span>Describe a topic, project, or kind of peer you hope to meet</span>
          </li>
          <li className="flex gap-[1.1vw] text-[2vw] leading-[1.32] text-text">
            <span className="mt-[.9vh] h-[.72vw] w-[.72vw] shrink-0 bg-primary" />
            <span>OpenAI returns up to five student suggestions with a reason for each</span>
          </li>
          <li className="flex gap-[1.1vw] text-[2vw] leading-[1.32] text-text">
            <span className="mt-[.9vh] h-[.72vw] w-[.72vw] shrink-0 bg-primary" />
            <span>Matching uses public profile fields, not email addresses or resumes</span>
          </li>
          <li className="flex gap-[1.1vw] text-[2vw] leading-[1.32] text-text">
            <span className="mt-[.9vh] h-[.72vw] w-[.72vw] shrink-0 bg-primary" />
            <span>Limit: five AI requests per browser session per hour; blocked requests do not call the model</span>
          </li>
        </ul>
      </div>
      <div className="absolute right-[5vw] top-[23vh] h-[64vh] w-[39vw] bg-[#ebe9df] p-[1.2vw]">
        <svg viewBox="0 0 740 680" className="h-full w-full" fill="none" aria-hidden="true">
          <path d="M370 226V302M370 302C278 332 207 358 157 408M370 302C453 331 512 354 576 407" stroke="#235b4c" strokeWidth="3" strokeOpacity=".65" />
          <path d="M370 302V405" stroke="#235b4c" strokeWidth="3" strokeOpacity=".65" />
          <rect x="100" y="57" width="540" height="170" rx="4" fill="#fffef9" />
          <path d="M147 104H586M147 126H521M147 148H556M147 184H315" stroke="#d9ddd3" strokeWidth="9" strokeLinecap="round" />
          <rect x="340" y="278" width="60" height="48" rx="24" fill="#d7e57d" />
          <path d="M357 295H383M357 307H376" stroke="#235b4c" strokeWidth="3" strokeLinecap="round" />
          <circle cx="157" cy="426" r="15" fill="#d77b62" />
          <circle cx="370" cy="426" r="15" fill="#d7e57d" />
          <circle cx="576" cy="426" r="15" fill="#235b4c" />
          <rect x="47" y="464" width="220" height="153" rx="4" fill="#fffef9" />
          <rect x="260" y="464" width="220" height="153" rx="4" fill="#235b4c" />
          <rect x="473" y="464" width="220" height="153" rx="4" fill="#fffef9" />
          <circle cx="91" cy="509" r="21" fill="#d7e57d" />
          <circle cx="304" cy="509" r="21" fill="#d77b62" />
          <circle cx="517" cy="509" r="21" fill="#e4ede5" />
          <path d="M127 501H229M127 518H204" stroke="#235b4c" strokeWidth="7" strokeLinecap="round" />
          <path d="M340 501H442M340 518H417" stroke="#d7e57d" strokeWidth="7" strokeLinecap="round" />
          <path d="M553 501H655M553 518H630" stroke="#235b4c" strokeWidth="7" strokeLinecap="round" />
          <rect x="74" y="558" width="166" height="13" rx="6.5" fill="#e4ede5" />
          <rect x="287" y="558" width="166" height="13" rx="6.5" fill="#173f35" />
          <rect x="500" y="558" width="166" height="13" rx="6.5" fill="#ebe9df" />
          <rect x="74" y="584" width="122" height="9" rx="4.5" fill="#ebe9df" />
          <rect x="287" y="584" width="122" height="9" rx="4.5" fill="#6d8e7c" />
          <rect x="500" y="584" width="122" height="9" rx="4.5" fill="#e4ede5" />
        </svg>
      </div>
    </div>
  );
}
