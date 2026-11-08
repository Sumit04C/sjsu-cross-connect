export default function ConnectionMessageDrafts() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text">
      <div className="absolute left-0 top-0 h-[100vh] w-[42vw] bg-[#d7e57d]" />
      <h1 className="serif-display absolute left-[7vw] top-[8vh] text-[4.3vw] font-medium leading-[1.05]">Connection-message drafts</h1>
      <div className="absolute left-[7vw] top-[31vh] w-[32vw]">
        <ul className="grid gap-[5vh]">
          <li className="flex gap-[1.2vw] text-[2.15vw] leading-[1.4] text-text">
            <span className="mt-[1vh] h-[.8vw] w-[.8vw] shrink-0 bg-[#235b4c]" />
            <span>Choose a student and optionally add context</span>
          </li>
          <li className="flex gap-[1.2vw] text-[2.15vw] leading-[1.4] text-text">
            <span className="mt-[1vh] h-[.8vw] w-[.8vw] shrink-0 bg-[#235b4c]" />
            <span>OpenAI drafts a first-contact message using public profile details</span>
          </li>
          <li className="flex gap-[1.2vw] text-[2.15vw] leading-[1.4] text-text">
            <span className="mt-[1vh] h-[.8vw] w-[.8vw] shrink-0 bg-[#235b4c]" />
            <span>The app displays the draft; it does not send the message</span>
          </li>
        </ul>
      </div>
      <div className="absolute right-[8vw] top-[24vh] h-[62vh] w-[42vw] rotate-[-1.3deg] bg-[#e4ede5] p-[1.5vw]">
        <div className="relative h-full bg-[#fffef9] p-[2.4vw] shadow-[.8vw_.8vh_0_rgba(24,59,55,.11)]">
          <div className="flex items-center gap-[1vw] border-b border-[#d9ddd3] pb-[2.1vh]">
            <span className="h-[3vw] w-[3vw] rounded-full bg-[#d77b62]" />
            <div className="flex-1">
              <div className="h-[.75vh] w-[12vw] bg-[#235b4c]" />
              <div className="mt-[1vh] h-[.5vh] w-[8vw] bg-[#d9ddd3]" />
            </div>
          </div>
          <div className="mt-[4vh] space-y-[1.7vh]">
            <div className="h-[.65vh] w-[29vw] bg-[#d9ddd3]" />
            <div className="h-[.65vh] w-[32vw] bg-[#d9ddd3]" />
            <div className="h-[.65vh] w-[25vw] bg-[#d9ddd3]" />
            <div className="h-[.65vh] w-[30vw] bg-[#d9ddd3]" />
          </div>
          <div className="mt-[4vh] space-y-[1.7vh]">
            <div className="h-[.65vh] w-[32vw] bg-[#d9ddd3]" />
            <div className="h-[.65vh] w-[26vw] bg-[#d9ddd3]" />
          </div>
          <div className="absolute bottom-[3vh] left-[2.4vw] flex items-center gap-[.8vw]">
            <span className="h-[.9vw] w-[.9vw] rounded-full bg-[#d77b62]" />
            <span className="h-[.5vh] w-[12vw] bg-[#ebe9df]" />
          </div>
          <div className="absolute bottom-[2.5vh] right-[2.5vw] h-[4vh] w-[10vw] bg-[#235b4c]" />
        </div>
      </div>
    </div>
  );
}
