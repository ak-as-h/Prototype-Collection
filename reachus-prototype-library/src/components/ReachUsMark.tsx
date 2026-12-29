export function ReachUsMark() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-white">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
          <path
            d="M5 17.5V7.5C5 6.67157 5.67157 6 6.5 6H12.5C14.7091 6 16.5 7.79086 16.5 10C16.5 12.2091 14.7091 14 12.5 14H8.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 14L17.5 18"
            stroke="#60A5FA"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="18.25" cy="6.75" r="2" fill="#60A5FA" />
        </svg>
      </div>
      <span className="text-[15px] font-semibold tracking-tight text-slate-900">
        Reach<span className="text-blue-700">Us</span>
      </span>
    </div>
  );
}
