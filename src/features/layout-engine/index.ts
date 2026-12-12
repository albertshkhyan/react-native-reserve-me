/**
 * Pure layout engine: the serialisable floor-plan document, asset catalogue,
 * geometry, chair layout, placement rules, snapping, history and
 * availability. No React, no three.js, no native modules.
 */
export * from './engine/types';
export * from './engine/document';
export * from './engine/geometry';
export * from './engine/chairs';
export * from './engine/placement';
export * from './engine/snapping';
export * from './engine/history';
export * from './engine/serialization';
export * from './engine/tables';
export * from './engine/tableOps';
export * from './engine/suggestions';
export * from './engine/environment';
export * from './engine/themes';
export * from './engine/rooms';
export * from './engine/walls';
export * from './engine/openings';
export * from './engine/areas';
export * from './engine/zoneOps';
export * from './engine/structures';
export * from './engine/selection';
export * from './engine/guides';
export * from './engine/templates';
export * from './engine/ids';
export * from './assets/registry';
