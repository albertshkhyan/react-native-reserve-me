# Motion and feedback

The builder should feel like a responsive tool. Motion explains what happened
and stays out of the way while the owner works. Every value below is the one
in the code.

## Camera

| Behaviour | Value | Where |
|---|---|---|
| Easing towards the goal pose | exponential, `k = 1 − e^(−14·dt)` (about 90% of the way in 165 ms) | `SceneController.stepCamera` |
| Orbit | yaw `0.008 rad` and pitch `0.006 rad` per point dragged, clamped 0.22–1.42 rad | `orbit` |
| Zoom | distance ÷ pinch scale, clamped 4–70 m | `zoom` |
| Pan | moves along the camera's right and forward vectors, scaled by distance; ground foreshortening corrected | `pan` |
| Open framing | room diagonal fitted to the narrower field of view × 0.6; pitch 0.95 rad | `frameRoom` |
| Guest preview | pitch eases to 0.42 rad, distance ≤ 13 m (eye-level view of the room); leaving it eases back to the exact edit view saved on entry | `setPreview` |
| Reduce Motion on | the camera jumps to its goal with no easing | `setReduceMotion` |

Rendering is on demand. Frames are drawn while the camera is easing, plus 2
settle frames, so an idle builder costs nothing.

## Objects

- **Selection**: a flat blue ring (`#3D8BFF`) under the selected object.
- **Dragging**: the object becomes a ghost tinted by placement:
  - green `#34C77B`: fine
  - amber `#F5A524`: tight gap
  - red `#F04438`: overlapping, or outside the room
- **Feedback pill**: shows the reason in words, such as "Overlaps another item"
  or "Less than 0.6 m to walk between items".
- **Drop**: a valid drop commits in one step. A red drop is refused, the object
  stays where it was, and a notice explains why ("… — not placed").
- **Snapping**: positions snap to 0.25 m and rotation to 15°. A selection haptic
  marks each rotation step and chair change.
- **Day / night**: the light intensities and sky colour switch at once.
  - Lamps show additive glow discs only at night.
  - There is no transition animation, so the switch is instant and reads
    clearly in either direction.

## Haptics (`expo-haptics`)

| Event | Haptic |
|---|---|
| Select, rotate, chair count, small changes | `selectionAsync` (tick) |
| Object placed, duplicated, drop committed | `impactAsync(Light)` |
| Action refused (would overlap, too many chairs, outside the room) | `notificationAsync(Warning)` |

Every haptic call is fire-and-forget, and errors are swallowed, so a device
without haptics behaves normally.

## Screen-level motion

| Moment | Motion |
|---|---|
| Builder opening | An "Opening floor plan…" cover over the GL view fades out over 220 ms once the first frame lands, so the owner never sees an empty or black canvas |
| Builder notices | Shown for 2.4 s, then removed |
| Owner intro | Each step fades out over 120 ms and in over 180 ms. With Reduce Motion it changes at once |
| Build tab | The raised amber button is static. It does not pulse or bounce; it is easy to find because of its size and colour |

## Rules for new motion

1. Motion must explain a change of state, such as where something went or why
   it was refused. Never add decorative loops.
2. Respect Reduce Motion (`AccessibilityInfo.isReduceMotionEnabled`), and give
   the reduced version a static equivalent.
3. Never drive animation through React state per frame. Use the scene's
   render-on-demand loop, or `Animated` / Reanimated with the native driver.
4. Pair a refusal with words, not only colour or a haptic.
