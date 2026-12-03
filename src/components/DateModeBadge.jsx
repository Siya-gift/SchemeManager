const badgeStyles = {
  Projected: "text-green-600 bg-green-200",
  Historical: "text-red-600 bg-red-200",
  Today: "text-blue-500 bg-blue-300",
};

function DateModeBadge({ dateMode }) {
  return (
    <span
      className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold normal-case align-middle ${badgeStyles[dateMode]}`}
    >
      {dateMode}
    </span>
  );
}

export default DateModeBadge;
