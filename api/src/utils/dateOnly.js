// Calendar day (YYYY-MM-DD) of a timestamp-without-time-zone value that only holds a date, such as the
// applicants' appointment_date. pg reads those in server time, so the day is taken in server time too.
export const dateOnly = (value) => {
  if (!(value instanceof Date)) return value;
  const pad = (n) => String(n).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
};
