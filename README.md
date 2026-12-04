# Funscript Preview

Read-only graph preview for `.funscript` files in Visual Studio Code. Inspect action positions over time, navigate long timelines, and identify speed warnings without modifying the source file.

## Quickstart

Install a packaged VSIX using **Extensions: Install from VSIX...**, then open a `.funscript` file. To build a VSIX from source, follow [Development](CONTRIBUTING.md).

Use **Reopen Editor With... → Text Editor** to edit the JSON and **Reopen Editor With... → Funscript Preview** to return to the graph. Changes to the text document update the preview automatically.

## Controls

| Gesture | Behavior |
| --- | --- |
| Option/Alt+Z | Toggle wrap |
| Shift+wheel | Pan along the timeline (scroll rows when wrapped) |
| Cmd/Ctrl+wheel | Zoom the time axis around the pointer |
| Horizontal trackpad | Pan in unwrapped mode |
| Wheel | Scroll rows in wrapped mode |

The toolbar also provides wrap, zoom in/out, and reset zoom controls. Wrap and zoom are shared across previews and saved for later sessions. Scroll position is per editor. Wrap is initially off.

## Speed colors and settings

Stationary segments are light blue. Moving segments within the configured speed range transition from light blue through yellow to orange. Moving segments outside the range are red and thicker. The toolbar counts low- and high-speed warnings separately.

| Setting | Default | Purpose |
| --- | ---: | --- |
| `funscriptPreview.minimumSpeed` | 10 | Minimum nonzero speed (pos/s); 0 disables low-speed warnings |
| `funscriptPreview.speedLimit` | 400 | Maximum speed (pos/s) |
| `funscriptPreview.initialSecondsPerScreen` | 20 | Initial and reset zoom span (seconds) |

The thresholds are visualization settings, not hardware specifications.

## Scope

The goal is to inspect action positions, timing, and movement speed within VS Code. Editing actions in the graph, playing media, controlling hardware, and applying `inverted` or `range` transformations are outside the current scope. The preview has no runtime dependencies or network requests.

## Key links

- [DesignDoc](DesignDoc.md): architecture and behavior contracts
- [Contributing](CONTRIBUTING.md): development, testing, and packaging
- Product scope: this README serves as the lightweight PRD.
