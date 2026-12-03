// "Local" date: the date on the user's clock (the server date is UTC).
export const toLocalDateString = (date: Date = new Date()): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const addDays = (date: Date, days: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export const parseIsoDate = (iso: string): Date => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const formatShortDate = (iso: string): string =>
  parseIsoDate(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
