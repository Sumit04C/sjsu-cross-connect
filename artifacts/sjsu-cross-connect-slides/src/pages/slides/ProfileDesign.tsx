export default function ProfileDesign() {
  return (
    <div className="w-screen h-screen overflow-hidden relative paper-grain bg-bg text-text">
      <h1 className="serif-display absolute left-[7vw] top-[8vh] text-[4.3vw] font-medium leading-[1.05]">Profile design</h1>
      <div className="absolute left-[7vw] top-[26vh] w-[58vw]">
        <ul className="grid gap-[3.8vh]">
          <li className="flex gap-[1.1vw] text-[2vw] leading-[1.34] text-text">
            <span className="mt-[.9vh] h-[.72vw] w-[.72vw] shrink-0 bg-primary" />
            <span>Required: first and last name, SJSU email, college, major, and 3–5 interests</span>
          </li>
          <li className="flex gap-[1.1vw] text-[2vw] leading-[1.34] text-text">
            <span className="mt-[.9vh] h-[.72vw] w-[.72vw] shrink-0 bg-primary" />
            <span>Optional: middle name, PDF/DOCX résumé up to 10 MB, and up to three external links</span>
          </li>
          <li className="flex gap-[1.1vw] text-[2vw] leading-[1.34] text-text">
            <span className="mt-[.9vh] h-[.72vw] w-[.72vw] shrink-0 bg-primary" />
            <span>The directory shows name, college, major, interests, and chosen links</span>
          </li>
          <li className="flex gap-[1.1vw] text-[2vw] leading-[1.34] text-text">
            <span className="mt-[.9vh] h-[.72vw] w-[.72vw] shrink-0 bg-primary" />
            <span>Profile email and résumé are excluded from public listings and AI requests</span>
          </li>
        </ul>
      </div>
      <div className="absolute right-[7vw] top-[25vh] h-[62vh] w-[25vw] bg-[#e4ede5] p-[1.6vw]">
        <div className="relative h-full border border-[#d9ddd3] bg-[#fffef9] p-[1.5vw]">
          <div className="absolute right-0 top-0 h-[6vh] w-[6vh] bg-[#d7e57d]" />
          <div className="mt-[2vh] flex items-center gap-[1vw]">
            <div className="h-[5.4vw] w-[5.4vw] rounded-full bg-[#d7e57d]" />
            <div className="flex-1">
              <div className="h-[.85vh] w-[12vw] bg-[#235b4c]" />
              <div className="mt-[1.3vh] h-[.55vh] w-[8vw] bg-[#d9ddd3]" />
            </div>
          </div>
          <div className="mt-[4vh] h-[.6vh] w-[17vw] bg-[#235b4c]" />
          <div className="mt-[1.7vh] h-[.52vh] w-[14vw] bg-[#d9ddd3]" />
          <div className="mt-[1vh] h-[.52vh] w-[15vw] bg-[#d9ddd3]" />
          <div className="mt-[1vh] h-[.52vh] w-[11vw] bg-[#d9ddd3]" />
          <div className="mt-[4vh] flex flex-wrap gap-[.65vw]">
            <span className="h-[2.4vh] w-[6vw] rounded-full bg-[#e4ede5]" />
            <span className="h-[2.4vh] w-[6.8vw] rounded-full bg-[#ebe9df]" />
            <span className="h-[2.4vh] w-[5.5vw] rounded-full bg-[#e4ede5]" />
            <span className="h-[2.4vh] w-[7.4vw] rounded-full bg-[#ebe9df]" />
          </div>
          <div className="mt-[5vh] border-t border-[#d9ddd3] pt-[2.5vh]">
            <div className="h-[.55vh] w-[8vw] bg-[#235b4c]" />
            <div className="mt-[1.6vh] flex gap-[.6vw]">
              <span className="h-[2vh] w-[7vw] bg-[#d7e57d]" />
              <span className="h-[2vh] w-[7vw] bg-[#e4ede5]" />
            </div>
          </div>
        </div>
      </div>
      <div className="absolute bottom-0 right-0 h-[1.1vh] w-[32vw] bg-[#d77b62]" />
    </div>
  );
}
