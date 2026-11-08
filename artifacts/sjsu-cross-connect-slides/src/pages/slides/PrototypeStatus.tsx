export default function PrototypeStatus() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text">
      <h1 className="serif-display absolute left-[7vw] top-[8vh] text-[4.3vw] font-medium leading-[1.05]">Prototype status</h1>
      <div className="absolute left-[7vw] top-[29vh] w-[49vw]">
        <ul className="grid gap-[4.7vh]">
          <li className="flex gap-[1.2vw] text-[2.15vw] leading-[1.38] text-text">
            <span className="mt-[1vh] h-[.8vw] w-[.8vw] shrink-0 bg-[#d77b62]" />
            <span>Demonstration prototype only; not intended for actual use</span>
          </li>
          <li className="flex gap-[1.2vw] text-[2.15vw] leading-[1.38] text-text">
            <span className="mt-[1vh] h-[.8vw] w-[.8vw] shrink-0 bg-[#d77b62]" />
            <span>Before real use: test with student users and review AI quality</span>
          </li>
          <li className="flex gap-[1.2vw] text-[2.15vw] leading-[1.38] text-text">
            <span className="mt-[1vh] h-[.8vw] w-[.8vw] shrink-0 bg-[#d77b62]" />
            <span>Define who can access saved history and how it should be deleted</span>
          </li>
        </ul>
      </div>
      <div className="absolute right-0 top-0 h-full w-[39vw] overflow-hidden bg-[#173f35]">
        <svg viewBox="0 0 740 1080" className="h-full w-full" fill="none" aria-hidden="true">
          <path d="M370 130V310C370 402 285 430 215 484C130 550 146 684 256 730C338 764 375 830 375 938" stroke="#d7e57d" strokeOpacity=".8" strokeWidth="3" />
          <path d="M515 157C515 316 450 362 386 410C308 468 302 548 352 600C418 670 537 691 539 809" stroke="#9fb79c" strokeOpacity=".4" strokeWidth="2" />
          <path d="M223 235C223 344 298 377 359 422" stroke="#9fb79c" strokeOpacity=".4" strokeWidth="2" />
          <circle cx="370" cy="130" r="12" fill="#d7e57d" />
          <circle cx="215" cy="484" r="11" fill="#d77b62" />
          <circle cx="256" cy="730" r="11" fill="#d7e57d" />
          <circle cx="375" cy="938" r="12" fill="#d7e57d" />
          <circle cx="515" cy="157" r="8" fill="#d77b62" />
          <circle cx="539" cy="809" r="8" fill="#d7e57d" />
          <path d="M0 310H740M0 772H740" stroke="#fffef9" strokeOpacity=".08" strokeWidth="1" />
          <path d="M132 0V1080M608 0V1080" stroke="#fffef9" strokeOpacity=".08" strokeWidth="1" />
          <rect x="122" y="344" width="176" height="142" rx="3" fill="#fffef9" />
          <circle cx="163" cy="385" r="16" fill="#d7e57d" />
          <rect x="190" y="378" width="84" height="7" rx="3.5" fill="#235b4c" />
          <rect x="190" y="395" width="62" height="5" rx="2.5" fill="#9aa79f" />
          <rect x="149" y="428" width="124" height="10" rx="5" fill="#e4ede5" />
          <rect x="431" y="585" width="190" height="144" rx="3" fill="#d7e57d" />
          <circle cx="473" cy="628" r="16" fill="#235b4c" />
          <rect x="501" y="621" width="89" height="7" rx="3.5" fill="#173f35" />
          <rect x="501" y="638" width="67" height="5" rx="2.5" fill="#83958a" />
          <rect x="459" y="672" width="135" height="10" rx="5" fill="#fffef9" />
          <path d="M274 815C300 790 323 775 352 765" stroke="#d77b62" strokeWidth="3" />
          <circle cx="274" cy="815" r="8" fill="#d77b62" />
        </svg>
      </div>
      <div className="absolute bottom-0 left-0 h-[1.2vh] w-[61vw] bg-[#d7e57d]" />
    </div>
  );
}
