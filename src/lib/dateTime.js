export const toLocalDateTimestamp = (dateValue) => {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateValue ?? ""));
  if (!dateMatch) {
    throw new RangeError("A valid YYYY-MM-DD date is required.");
  }

  const [, yearValue, monthValue, dayValue] = dateMatch;
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const now = new Date();
  const timestamp = new Date(
    year,
    month - 1,
    day,
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds(),
  );

  if (
    timestamp.getFullYear() !== year ||
    timestamp.getMonth() !== month - 1 ||
    timestamp.getDate() !== day
  ) {
    throw new RangeError("A valid calendar date is required.");
  }

  return timestamp.toISOString();
};

export const toLocalDateInputValue = (value) => {
  const dateValue = String(value ?? "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return dateValue;

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return dateValue.slice(0, 10);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
