interface ThumbPositionParams {
  value: number;
  min: number;
  max: number;
  trackWidth: number;
  thumbSize: number;
}

export const calculateThumbPosition = ({
  value,
  min,
  max,
  trackWidth,
  thumbSize,
}: ThumbPositionParams): number => {
  const position = ((value - min) / (max - min)) * (trackWidth - thumbSize);
  const centerOffset = thumbSize / 2;
  return position - centerOffset;
};
