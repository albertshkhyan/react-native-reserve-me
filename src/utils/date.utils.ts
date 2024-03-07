import { format, isToday, parseISO } from 'date-fns';

/**
 * Formats an ISO date string to a human-readable string.
 * If the date is today, it returns "Today, HH:mm".
 * Otherwise, it returns "yyyy-MM-dd, HH:mm".
 *
 * @param isoDateString - The ISO date string to format.
 * @returns - The formatted date string.
 */
// Example usage:
// '2024-02-29T19:30:00Z'-> Outputs: "Today, 19:30" if it's the current date, otherwise "2024-02-29, 19:30"
export const formatDateToReadableString = (isoDateString: string): string => {
  // Parse the ISO string to a Date object
  const date = parseISO(isoDateString);

  // Format the time part of the date
  const formattedTime = format(date, 'HH:mm');

  // Check if the date is today and format accordingly
  return isToday(date)
    ? `Today, ${formattedTime}`
    : `${format(date, 'yyyy-MM-dd')}, ${formattedTime}`;
};

export const getYesterdayInISO = () => {
  const today = new Date(); // Gets today's date and time
  const yesterday = new Date(today); // Create a new Date object with today's date and time
  yesterday.setDate(yesterday.getDate() - 1); // Subtract one day
  return yesterday.toISOString(); // Convert to ISO format
};
