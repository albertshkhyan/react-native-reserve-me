import { CommonColors, GrayShades, ThemePalette } from '@app/theme/types';

// export const resolveColor = (color: string, palette: ThemePalette): string => {
//   // Direct check for predefined colors in the palette
//   if (color in palette) {
//     return palette[color as keyof ThemePalette] as string;
//   }
//
//   // Handle common color keys, including 'error'
//   console.log(
//     "fasdf42 color.startsWith('common.')",
//     color.startsWith('common.'),
//   );
//   if (color.startsWith('common.')) {
//     const [_, colorKey, shade] = color.split(/[\.\[\]]/).filter(Boolean);
//     // Handle gray shades specifically
//     if (colorKey === 'gray' && shade) {
//       const grayShadeValue = palette.common.gray[shade as keyof GrayShades];
//       if (grayShadeValue) {
//         return grayShadeValue;
//       }
//     }
//
//     // Directly return other common colors, including 'error'
//     console.log('dsf23n9 palette.common', palette.common);
//     const commonColorValue = palette.common[colorKey as keyof CommonColors];
//     console.log('dsf23n9 commonColorValue', commonColorValue);
//     if (typeof commonColorValue === 'string') {
//       return commonColorValue;
//     }
//   }
//
//   // Fallback for directly specified colors
//   return color;
// };

export const resolveColor = (color: string, palette: ThemePalette) => {
  // Handle common color keys like 'common.red' or 'common.gray[400]'
  if (color.startsWith('common.')) {
    const [_, colorKey, shade] = color.split(/[.[\]]/).filter(Boolean);

    // Handle gray shades
    if (colorKey === 'gray' && shade && shade in palette.common.gray) {
      return palette.common.gray[shade as unknown as keyof GrayShades];
    }

    // Handle other common colors
    if (colorKey in palette.common) {
      return palette.common[colorKey as keyof Omit<CommonColors, 'gray'>];
    }
  }

  // Handle primary, secondary, text, etc.
  if (color in palette) {
    return palette[color as keyof Omit<ThemePalette, 'common'>];
  }

  // Assume it's a hex color or a named CSS color
  return color;
};
