import { touch, updateFloor } from './document';
import { EnvironmentPresetId, LayoutDocument, MaterialId, TimeOfDay } from './types';

/**
 * Lighting moods for the 3D view. A look is plain data; the renderer turns
 * it into lights. Presets change how the room is lit, never what is in it.
 * Rain, snow and particles are not part of these looks yet.
 */
export interface EnvironmentLook {
  sky: string;
  /** Hemisphere light: sky colour, ground colour, strength. */
  ambientSky: string;
  ambientGround: string;
  ambient: number;
  sunColor: string;
  sun: number;
  /** Sun height above the horizon and compass angle, in radians. */
  sunElevation: number;
  sunAzimuth: number;
  /** Floor lamps and neon glow. */
  lampsOn: boolean;
  exposure: number;
}

export const DAY_LOOK: EnvironmentLook = {
  sky: '#E6E1D8',
  ambientSky: '#FFFFFF',
  ambientGround: '#B9A98F',
  ambient: 0.95,
  sunColor: '#FFF4E0',
  sun: 1.2,
  sunElevation: 1.1,
  sunAzimuth: 0.6,
  lampsOn: false,
  exposure: 1,
};

export const NIGHT_LOOK: EnvironmentLook = {
  sky: '#0E1320',
  ambientSky: '#6F7FA8',
  ambientGround: '#2A2A34',
  ambient: 0.5,
  sunColor: '#8FA2D6',
  sun: 0.3,
  sunElevation: 1.1,
  sunAzimuth: 0.6,
  lampsOn: true,
  exposure: 1,
};

export interface EnvironmentPreset {
  id: EnvironmentPresetId;
  name: string;
  timeOfDay: TimeOfDay;
  look: EnvironmentLook;
}

const preset = (
  id: EnvironmentPresetId,
  name: string,
  timeOfDay: TimeOfDay,
  look: Partial<EnvironmentLook>,
): EnvironmentPreset => ({
  id,
  name,
  timeOfDay,
  look: { ...(timeOfDay === 'day' ? DAY_LOOK : NIGHT_LOOK), ...look },
});

export const ENVIRONMENT_PRESETS: EnvironmentPreset[] = [
  preset('morning', 'Morning', 'day', {
    sky: '#DCE6EE',
    ambientSky: '#EAF2FF',
    ambient: 0.85,
    sunColor: '#FFE7C2',
    sun: 1.05,
    sunElevation: 0.45,
    sunAzimuth: -0.9,
  }),
  preset('lunch', 'Lunch', 'day', { sunElevation: 1.35, sun: 1.3, ambient: 1.0 }),
  preset('sunset', 'Sunset', 'day', {
    sky: '#F0C9A0',
    ambientSky: '#FFEBD6',
    ambientGround: '#8A6A55',
    ambient: 0.92,
    sunColor: '#FF9A55',
    sun: 1.3,
    sunElevation: 0.22,
    sunAzimuth: 2.2,
    lampsOn: true,
  }),
  preset('romantic', 'Romantic dinner', 'night', {
    sky: '#1A0F14',
    ambientSky: '#FFEADC',
    ambientGround: '#6E5A52',
    ambient: 0.85,
    sunColor: '#FFC9A0',
    sun: 0.45,
  }),
  preset('rainy', 'Rainy evening', 'night', {
    sky: '#2A3036',
    ambientSky: '#E4ECF2',
    ambientGround: '#5E646B',
    ambient: 0.85,
    sunColor: '#C4D0DC',
    sun: 0.4,
  }),
  preset('winter', 'Winter night', 'night', {
    sky: '#121B2C',
    ambientSky: '#E6EEFF',
    ambientGround: '#5C6478',
    ambient: 0.85,
    sunColor: '#D8E6FF',
    sun: 0.4,
  }),
  preset('grandOpening', 'Grand opening', 'night', {
    sky: '#1B1530',
    ambientSky: '#FFF0D2',
    ambientGround: '#6E5A48',
    ambient: 0.95,
    sunColor: '#FFD98C',
    sun: 0.55,
  }),
  preset('specialEvent', 'Special event', 'night', {
    sky: '#0B0A1E',
    ambientSky: '#E6DEFF',
    ambientGround: '#4A5A78',
    ambient: 0.85,
    sunColor: '#7FE0FF',
    sun: 0.5,
  }),
];

export const findPreset = (id: string | undefined) => ENVIRONMENT_PRESETS.find(p => p.id === id);

/** The look to render for a document's environment. */
export const environmentLook = (env: LayoutDocument['environment']): EnvironmentLook =>
  findPreset(env.preset)?.look ?? (env.timeOfDay === 'night' ? NIGHT_LOOK : DAY_LOOK);

/** Sets a lighting preset (or clears it with null). Day/night follows the preset. */
export const setEnvironmentPreset = (doc: LayoutDocument, id: EnvironmentPresetId | null) => {
  const p = id ? findPreset(id) : undefined;
  const environment = p ? { timeOfDay: p.timeOfDay, preset: p.id } : { timeOfDay: doc.environment.timeOfDay };
  return touch({ ...doc, environment });
};

export const setWallMaterial = (doc: LayoutDocument, material: MaterialId, floorId?: string) =>
  updateFloor(doc, floorId, floor => ({ ...floor, room: { ...floor.room, wallMaterial: material } }));
