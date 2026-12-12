let counter = 0;

/** Short unique id, unique within this process and across restarts. */
export const createId = (prefix: string) => {
  counter = (counter + 1) % 1679616;
  return `${prefix}_${Date.now().toString(36)}${counter
    .toString(36)
    .padStart(4, '0')}${Math.floor(Math.random() * 1296)
    .toString(36)
    .padStart(2, '0')}`;
};
