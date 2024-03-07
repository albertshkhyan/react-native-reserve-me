// Helper function to generate initials from a string
// Extracts the first letter of each word from `name`
// Example: If `name` is "John Doe", `matches` will be ["J", "D"]
export const getInitials = (name: string): string => {
  const matches = name.match(/\b\w/g) || [];
  const initials = (
    (matches.shift() || '') + (matches.pop() || '')
  ).toUpperCase();
  return initials;
};
