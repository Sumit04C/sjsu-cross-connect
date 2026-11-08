export default function RequestHistoryRetention() {
  return (
    <div className="w-screen h-screen overflow-hidden relative paper-grain bg-bg text-text">
      <h1 className="serif-display absolute left-[7vw] top-[8vh] text-[4.3vw] font-medium leading-[1.05]">Request history and retention</h1>
      <div className="absolute left-[7vw] top-[29vh] w-[86vw]">
        <div className="grid grid-cols-[.75fr_1.25fr] items-center gap-[4vw] border-b border-[#d9ddd3] py-[3.2vh]">
          <span className="h-[.7vh] w-[23vw] bg-[#235b4c]" />
          <p className="m-0 text-[2.15vw] leading-[1.35]">Separate database tables store match requests and message drafts</p>
        </div>
        <div className="grid grid-cols-[.75fr_1.25fr] items-center gap-[4vw] border-b border-[#d9ddd3] py-[3.2vh]">
          <span className="h-[.7vh] w-[17vw] bg-[#d77b62]" />
          <p className="m-0 text-[2.15vw] leading-[1.35]">Each record includes submitted input, AI output when available, status, and timestamps</p>
        </div>
        <div className="mt-[2.3vh] grid grid-cols-[.75fr_1.25fr] items-center gap-[4vw] bg-[#d7e57d] px-[2vw] py-[3.2vh]">
          <span className="h-[.7vh] w-[13vw] bg-[#173f35]" />
          <p className="m-0 text-[2.15vw] leading-[1.35] text-[#173f35]">Records are not automatically deleted</p>
        </div>
        <div className="grid grid-cols-[.75fr_1.25fr] items-center gap-[4vw] border-b border-[#d9ddd3] py-[3.2vh]">
          <span className="h-[.7vh] w-[20vw] bg-[#235b4c]" />
          <p className="m-0 text-[2.15vw] leading-[1.35]">Development currently contains 10 synthetic history records per table</p>
        </div>
      </div>
      <div className="absolute bottom-0 right-0 h-[1.2vh] w-[25vw] bg-[#235b4c]" />
    </div>
  );
}
