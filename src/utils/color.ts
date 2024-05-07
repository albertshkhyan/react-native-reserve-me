import { hexTransparencies } from '../constants/color';

export const addColorOpacity = (
  hex: string,
  opacity: keyof typeof hexTransparencies,
) => {
  return `${hex}${hexTransparencies[opacity]}`;
};
