import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { ProceduralModel } from '@features/layout-engine';

/** Simple stroke icons drawn for this project (24×24 grid). */
export type IconName =
  | 'back'
  | 'undo'
  | 'redo'
  | 'sun'
  | 'moon'
  | 'eye'
  | 'rotateLeft'
  | 'rotateRight'
  | 'copy'
  | 'trash'
  | 'check'
  | 'plus'
  | 'minus'
  | 'grid'
  | 'cube'
  | 'save'
  | 'edit'
  | 'palette'
  | 'ruler'
  | 'mirror'
  | 'group';

const paths: Record<IconName, (c: string) => React.ReactNode> = {
  back: c => <Path d="M15 5 L8 12 L15 19" stroke={c} />,
  ruler: c => (
    <>
      <Path d="M3 16 L16 3 L21 8 L8 21 Z" stroke={c} />
      <Path d="M7 12 L9 14 M10 9 L12 11 M13 6 L15 8" stroke={c} />
    </>
  ),
  mirror: c => (
    <>
      <Path d="M12 3 V21" stroke={c} strokeDasharray="2 2" />
      <Path d="M9 7 L4 12 L9 17 Z M15 7 L20 12 L15 17 Z" stroke={c} />
    </>
  ),
  group: c => (
    <>
      <Path d="M3 3 H8 M16 3 H21 V8 M21 16 V21 H16 M8 21 H3 V16 M3 8 V3" stroke={c} />
      <Path d="M7 7 H12 V12 H7 Z M12 12 H17 V17 H12 Z" stroke={c} />
    </>
  ),
  undo: c => (
    <>
      <Path d="M9 14 L4 9 L9 4" stroke={c} />
      <Path d="M4 9 H14 A6 6 0 0 1 14 21 H10" stroke={c} />
    </>
  ),
  redo: c => (
    <>
      <Path d="M15 14 L20 9 L15 4" stroke={c} />
      <Path d="M20 9 H10 A6 6 0 0 0 10 21 H14" stroke={c} />
    </>
  ),
  sun: c => (
    <>
      <Circle cx={12} cy={12} r={4} stroke={c} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map(a => {
        const r = (a * Math.PI) / 180;
        return (
          <Line
            key={a}
            x1={12 + Math.cos(r) * 7}
            y1={12 + Math.sin(r) * 7}
            x2={12 + Math.cos(r) * 9.5}
            y2={12 + Math.sin(r) * 9.5}
            stroke={c}
          />
        );
      })}
    </>
  ),
  moon: c => <Path d="M19.5 14.5 A8 8 0 1 1 9.5 4.5 A6.5 6.5 0 0 0 19.5 14.5 Z" stroke={c} />,
  palette: c => (
    <>
      <Path d="M12 3 A9 9 0 1 0 12 21 C13.5 21 14 20 13.4 18.8 C12.8 17.6 13.6 16 15 16 H17 A4 4 0 0 0 21 12 A9 9 0 0 0 12 3 Z" stroke={c} />
      <Circle cx={7.5} cy={11} r={1.2} stroke={c} />
      <Circle cx={10.5} cy={7} r={1.2} stroke={c} />
      <Circle cx={15} cy={7.5} r={1.2} stroke={c} />
    </>
  ),
  eye: c => (
    <>
      <Path d="M2 12 C5.5 6 18.5 6 22 12 C18.5 18 5.5 18 2 12 Z" stroke={c} />
      <Circle cx={12} cy={12} r={3} stroke={c} />
    </>
  ),
  rotateLeft: c => (
    <>
      <Path d="M4 4 V9 H9" stroke={c} />
      <Path d="M4.6 9 A8 8 0 1 1 6.3 17.7" stroke={c} />
    </>
  ),
  rotateRight: c => (
    <>
      <Path d="M20 4 V9 H15" stroke={c} />
      <Path d="M19.4 9 A8 8 0 1 0 17.7 17.7" stroke={c} />
    </>
  ),
  copy: c => (
    <>
      <Rect x={9} y={9} width={11} height={11} rx={2} stroke={c} />
      <Path d="M15 9 V6 A2 2 0 0 0 13 4 H6 A2 2 0 0 0 4 6 V13 A2 2 0 0 0 6 15 H9" stroke={c} />
    </>
  ),
  trash: c => (
    <>
      <Path d="M4 7 H20" stroke={c} />
      <Path d="M9 7 V4 H15 V7" stroke={c} />
      <Path d="M6 7 L7 20 H17 L18 7" stroke={c} />
    </>
  ),
  check: c => <Path d="M5 12.5 L10 17 L19 7" stroke={c} />,
  plus: c => <Path d="M12 5 V19 M5 12 H19" stroke={c} />,
  minus: c => <Path d="M5 12 H19" stroke={c} />,
  grid: c => (
    <>
      <Rect x={4} y={4} width={16} height={16} rx={2} stroke={c} />
      <Path d="M4 12 H20 M12 4 V20" stroke={c} />
    </>
  ),
  cube: c => (
    <>
      <Path d="M12 3 L20 7.5 V16.5 L12 21 L4 16.5 V7.5 Z" stroke={c} />
      <Path d="M4 7.5 L12 12 L20 7.5 M12 12 V21" stroke={c} />
    </>
  ),
  save: c => (
    <>
      <Path d="M5 4 H16 L20 8 V20 H5 Z" stroke={c} />
      <Path d="M8 4 V9 H15 V4 M8 20 V14 H16 V20" stroke={c} />
    </>
  ),
  edit: c => <Path d="M4 20 H8 L19 9 L15 5 L4 16 Z M13 7 L17 11" stroke={c} />,
};

export const Icon = ({
  name,
  color = '#FFFFFF',
  size = 22,
}: {
  name: IconName;
  color?: string;
  size?: number;
}) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round">
    {paths[name](color)}
  </Svg>
);

/** Top-down glyph for an asset in the tray. */
export const AssetGlyph = ({
  model,
  color = '#F1F1F3',
  size = 44,
}: {
  model: ProceduralModel;
  color?: string;
  size?: number;
}) => {
  const seat = (cx: number, cy: number, k: number) => (
    <Rect key={k} x={cx - 3} y={cy - 3} width={6} height={6} rx={1.5} fill={color} opacity={0.55} />
  );
  let body: React.ReactNode;
  switch (model) {
    case 'roundTable':
      body = (
        <>
          <Circle cx={22} cy={22} r={10} fill={color} />
          {[0, 1, 2, 3, 4, 5].map(i => {
            const a = (i * Math.PI) / 3 - Math.PI / 2;
            return seat(22 + Math.cos(a) * 16, 22 + Math.sin(a) * 16, i);
          })}
        </>
      );
      break;
    case 'squareTable':
      body = (
        <>
          <Rect x={13} y={13} width={18} height={18} rx={2} fill={color} />
          {seat(22, 7, 0)}
          {seat(22, 37, 1)}
          {seat(7, 22, 2)}
          {seat(37, 22, 3)}
        </>
      );
      break;
    case 'rectTable':
      body = (
        <>
          <Rect x={6} y={15} width={32} height={14} rx={2} fill={color} />
          {[12, 22, 32].map((x, i) => seat(x, 8, i))}
          {[12, 22, 32].map((x, i) => seat(x, 36, i + 3))}
        </>
      );
      break;
    case 'sofa':
      body = <Path d="M6 14 H38 V32 H6 Z M6 14 V32 M10 18 H34 V32" fill={color} opacity={0.9} />;
      break;
    case 'plant':
      body = (
        <>
          <Circle cx={22} cy={22} r={13} fill="#4E7A47" />
          <Circle cx={17} cy={18} r={6} fill="#6A9B5F" />
          <Circle cx={27} cy={25} r={5} fill="#6A9B5F" />
        </>
      );
      break;
    case 'rug':
      body = (
        <>
          <Rect x={8} y={12} width={28} height={20} rx={1} fill="#B5603F" />
          <Rect x={12} y={16} width={20} height={12} rx={1} fill="none" stroke={color} strokeWidth={1.5} />
        </>
      );
      break;
    case 'floorLamp':
      body = (
        <>
          <Circle cx={22} cy={22} r={12} fill="#FFC978" opacity={0.35} />
          <Circle cx={22} cy={22} r={6} fill="#FFC978" />
        </>
      );
      break;
    case 'column':
      body = (
        <>
          <Rect x={12} y={12} width={20} height={20} fill="none" stroke={color} strokeWidth={1.5} opacity={0.55} />
          <Rect x={15} y={15} width={14} height={14} fill={color} />
        </>
      );
      break;
    case 'roundColumn':
      body = (
        <>
          <Circle cx={22} cy={22} r={11} fill="none" stroke={color} strokeWidth={1.5} opacity={0.55} />
          <Circle cx={22} cy={22} r={8} fill={color} />
        </>
      );
      break;
    case 'partition':
      body = (
        <>
          <Rect x={5} y={20} width={34} height={4} rx={1} fill={color} />
          <Rect x={5} y={17} width={3} height={10} fill={color} opacity={0.55} />
          <Rect x={36} y={17} width={3} height={10} fill={color} opacity={0.55} />
        </>
      );
      break;
    default:
      body = <Rect x={10} y={10} width={24} height={24} fill={color} />;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44">
      {body}
    </Svg>
  );
};
