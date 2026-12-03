import { toLocalDateInputValue } from "./dateTime.js";

export const getContributionDueDates = (joinedDateValue, throughDateValue) => {
  const joinedDateString = toLocalDateInputValue(joinedDateValue);
  const throughDateString = toLocalDateInputValue(throughDateValue);
  const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
  const joinedMatch = joinedDateString.match(datePattern);
  const throughMatch = throughDateString.match(datePattern);

  if (!joinedMatch || !throughMatch || joinedDateString > throughDateString) {
    return [];
  }

  const joinedYear = Number(joinedMatch[1]);
  const joinedMonth = Number(joinedMatch[2]);
  const joinedDay = Number(joinedMatch[3]);
  const throughYear = Number(throughMatch[1]);
  const throughMonth = Number(throughMatch[2]);
  const throughDay = Number(throughMatch[3]);
  const joinedDate = new Date(Date.UTC(joinedYear, joinedMonth - 1, joinedDay));
  const throughDate = new Date(Date.UTC(throughYear, throughMonth - 1, throughDay));

  if (
    joinedDate.toISOString().slice(0, 10) !== joinedDateString ||
    throughDate.toISOString().slice(0, 10) !== throughDateString
  ) {
    return [];
  }

  const dueDates = [];

  for (
    let year = joinedYear, month = joinedMonth;
    year < throughYear || (year === throughYear && month <= throughMonth);
    month += 1
  ) {
    if (month > 12) {
      year += 1;
      month = 1;
    }

    const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const day = Math.min(joinedDay, lastDayOfMonth);
    const dueDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    if (dueDate <= throughDateString) {
      dueDates.push(dueDate);
    }
  }

  return dueDates;
};
