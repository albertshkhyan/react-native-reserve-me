# Asset manifest

Every 3D asset, icon and texture in the admin area and the builder is
**original and project-owned**. Each one is built in code at runtime, so there
are no model files, texture images or third-party packs. Nothing needs
attribution or a licence check.

## 3D assets (`src/features/layout-engine/assets/registry.ts`, meshes in `restaurant-builder/render/models.ts`)

| Id | Name | Category | Footprint | Chairs | Licence |
|---|---|---|---|---|---|
| `table.round.small` | Round table | Tables | circle r 0.45 m | 2 by default, up to 6 | Project-owned (original) |
| `table.round.large` | Large round table | Tables | circle r 0.7 m | yes | Project-owned (original) |
| `table.square` | Square table | Tables | 0.8 × 0.8 m | yes | Project-owned (original) |
| `table.rect` | Long table | Tables | 1.8 × 0.9 m | yes | Project-owned (original) |
| `seating.sofa` | Sofa | Seating | 2.0 × 0.85 m | – | Project-owned (original) |
| `decor.plant` | Potted plant | Decor | circle r 0.3 m | – | Project-owned (original) |
| `decor.rug` | Rug (does not collide) | Decor | 3.0 × 2.0 m | – | Project-owned (original) |
| `lighting.floorLamp` | Floor lamp | Lighting | circle r 0.22 m | – | Project-owned (original) |

The meshes are made from three.js primitives (boxes, cylinders, spheres)
with `MeshLambertMaterial`. Geometries and materials are cached and shared.

## Materials

Flat colours only, with no texture files:

| Id | Name | Colour |
|---|---|---|
| `lightOak` | Light oak | `#C9A27A` |
| `darkWalnut` | Dark walnut | `#5B3B28` |
| `marble` | Marble | `#E8E6E1` |
| `concrete` | Concrete | `#9C9A96` |
| `terracotta` | Terracotta | `#B5603F` |
| `linen` | Linen (walls) | `#D9D2C3` |
| `brushedMetal` | Brushed metal | `#8E9196` |

Floors use the first five.

## Generated textures

- **Lamp glow**: a 64 × 64 radial gradient `DataTexture`, generated at runtime
  in `SceneController` (`glowTexture()`).
- **Contact shadows**: circle meshes at 16% opacity. There is no image.

## Icons

- Builder and owner tab icons are hand-drawn SVG paths in
  `restaurant-builder/ui/Icon.tsx` and `admin/navigation/AdminTabBar.tsx`,
  together with the inventory glyphs (`AssetGlyph`). They are project-owned
  (original).
- The guest app's existing icons in `src/assets/icons` are unchanged.

## Fonts

Only the Roboto family already bundled in `src/assets/fonts` (Regular, Medium,
Bold). No fonts were added.

## Adding assets later

Any model, texture or sound added later needs a row in this file with source,
author, licence and proof of commercial use. Licences that forbid commercial
use (NC) or derivatives (ND) are not allowed.
