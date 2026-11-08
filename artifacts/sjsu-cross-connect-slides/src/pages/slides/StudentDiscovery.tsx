export default function StudentDiscovery() {
  return (
    <div className="w-screen h-screen overflow-hidden relative paper-grain bg-bg text-text">
      <div className="absolute left-0 top-0 h-full w-[1.2vw] bg-accent" />
      <h1 className="serif-display absolute left-[7vw] top-[8vh] text-[4.3vw] font-medium leading-[1.05]">Student discovery</h1>
      <div className="absolute left-[7vw] top-[27vh] w-[46vw]">
        <ul className="grid gap-[4.2vh]">
          <li className="flex gap-[1.2vw] text-[2vw] leading-[1.38] text-text">
            <span className="mt-[.9vh] h-[.75vw] w-[.75vw] shrink-0 bg-primary" />
            <span>Search profiles by name, college, major, or interest</span>
          </li>
          <li className="flex gap-[1.2vw] text-[2vw] leading-[1.38] text-text">
            <span className="mt-[.9vh] h-[.75vw] w-[.75vw] shrink-0 bg-primary" />
            <span>Filter by college, major, and interest with searchable checkboxes</span>
          </li>
          <li className="flex gap-[1.2vw] text-[2vw] leading-[1.38] text-text">
            <span className="mt-[.9vh] h-[.75vw] w-[.75vw] shrink-0 bg-primary" />
            <span>Expand interests and external links for more detail</span>
          </li>
        </ul>
      </div>
      <div className="absolute right-[5.5vw] top-[22vh] h-[63vh] w-[40vw] rotate-[1.5deg] bg-[#235b4c] p-[1.5vw] shadow-[1.1vw_1.2vh_0_#d7e57d]">
        <div className="h-full w-full bg-[#fffef9] p-[1.5vw]">
          <div className="flex h-[7vh] items-center gap-[1vw] border border-[#d9ddd3] px-[1.2vw]">
            <span className="h-[1.25vw] w-[1.25vw] rounded-full border-[2px] border-[#65736d]" />
            <span className="h-[.6vh] w-[14vw] rounded-full bg-[#ebe9df]" />
          </div>
          <div className="mt-[2vh] grid grid-cols-3 gap-[.7vw]">
            <div className="h-[5vh] border border-[#d9ddd3] bg-[#e4ede5]" />
            <div className="h-[5vh] border border-[#d9ddd3] bg-[#e4ede5]" />
            <div className="h-[5vh] border border-[#d9ddd3] bg-[#e4ede5]" />
          </div>
          <div className="mt-[2.5vh] grid grid-cols-2 gap-[1vw]">
            <div className="h-[14vh] border border-[#d9ddd3] bg-[#f5f3ed] p-[1vw]">
              <div className="flex gap-[.8vw]">
                <span className="h-[2.1vw] w-[2.1vw] rounded-full bg-[#d7e57d]" />
                <div className="flex-1 pt-[.3vh]">
                  <span className="block h-[.65vh] w-[8vw] bg-[#235b4c]" />
                  <span className="mt-[1vh] block h-[.48vh] w-[6vw] bg-[#d9ddd3]" />
                </div>
              </div>
              <div className="mt-[2vh] flex gap-[.45vw]">
                <span className="h-[1.8vh] w-[4.6vw] rounded-full bg-[#e4ede5]" />
                <span className="h-[1.8vh] w-[4.2vw] rounded-full bg-[#ebe9df]" />
              </div>
            </div>
            <div className="h-[14vh] border border-[#d9ddd3] bg-[#f5f3ed] p-[1vw]">
              <div className="flex gap-[.8vw]">
                <span className="h-[2.1vw] w-[2.1vw] rounded-full bg-[#d77b62]" />
                <div className="flex-1 pt-[.3vh]">
                  <span className="block h-[.65vh] w-[8vw] bg-[#235b4c]" />
                  <span className="mt-[1vh] block h-[.48vh] w-[5.5vw] bg-[#d9ddd3]" />
                </div>
              </div>
              <div className="mt-[2vh] flex gap-[.45vw]">
                <span className="h-[1.8vh] w-[4.3vw] rounded-full bg-[#e4ede5]" />
                <span className="h-[1.8vh] w-[5vw] rounded-full bg-[#ebe9df]" />
              </div>
            </div>
            <div className="h-[14vh] border border-[#d9ddd3] bg-[#f5f3ed] p-[1vw]">
              <div className="flex gap-[.8vw]">
                <span className="h-[2.1vw] w-[2.1vw] rounded-full bg-[#e4ede5]" />
                <div className="flex-1 pt-[.3vh]">
                  <span className="block h-[.65vh] w-[7vw] bg-[#235b4c]" />
                  <span className="mt-[1vh] block h-[.48vh] w-[6vw] bg-[#d9ddd3]" />
                </div>
              </div>
              <div className="mt-[2vh] flex gap-[.45vw]">
                <span className="h-[1.8vh] w-[4.8vw] rounded-full bg-[#ebe9df]" />
                <span className="h-[1.8vh] w-[4vw] rounded-full bg-[#e4ede5]" />
              </div>
            </div>
            <div className="h-[14vh] border border-[#d9ddd3] bg-[#f5f3ed] p-[1vw]">
              <div className="flex gap-[.8vw]">
                <span className="h-[2.1vw] w-[2.1vw] rounded-full bg-[#d7e57d]" />
                <div className="flex-1 pt-[.3vh]">
                  <span className="block h-[.65vh] w-[8vw] bg-[#235b4c]" />
                  <span className="mt-[1vh] block h-[.48vh] w-[5vw] bg-[#d9ddd3]" />
                </div>
              </div>
              <div className="mt-[2vh] flex gap-[.45vw]">
                <span className="h-[1.8vh] w-[4vw] rounded-full bg-[#e4ede5]" />
                <span className="h-[1.8vh] w-[5vw] rounded-full bg-[#ebe9df]" />
              </div>
            </div>
          </div>
          <div className="mt-[2vh] h-[.55vh] w-[17vw] bg-[#ebe9df]" />
        </div>
      </div>
      <div className="absolute bottom-[7vh] left-[7vw] h-[.35vh] w-[22vw] bg-primary" />
    </div>
  );
}
