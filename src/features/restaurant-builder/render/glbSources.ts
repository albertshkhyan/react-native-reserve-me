import { GlbModelId } from '@features/layout-engine';

/**
 * Bundled GLB files, by model id. Metro bundles `.glb` as an asset
 * (metro.config.js); `require` gives an asset module id for expo-asset.
 * Kept apart from the loader so tests can map `.glb` to a stub.
 */
export const GLB_SOURCES: Record<GlbModelId, number> = {
  'kenney/table': require('../../../../assets/models/kenney/table.glb'),
  'kenney/chairCushion': require('../../../../assets/models/kenney/chairCushion.glb'),
  'kenney/loungeSofa': require('../../../../assets/models/kenney/loungeSofa.glb'),
  'kenney/pottedPlant': require('../../../../assets/models/kenney/pottedPlant.glb'),
  'kenney/rugRectangle': require('../../../../assets/models/kenney/rugRectangle.glb'),
  'kenney/lampRoundFloor': require('../../../../assets/models/kenney/lampRoundFloor.glb'),
};
