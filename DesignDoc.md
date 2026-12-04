# DesignDoc: Funscript Preview

**Document Status:** Draft  
**Development Status:** Done

## Abstract/Summary

The extension presents a read-only graph backed by the VS Code text document. A shared preference store maintains zoom and wrap independently of each editor's scroll position. Canvas renders visible timeline intervals using speed colors derived from the original action pairs.

### Data and display contracts

| Concept | Contract |
| --- | --- |
| Action | Finite `at` in milliseconds (0 to `Number.MAX_SAFE_INTEGER`), finite `pos` in 0–100 |
| Timeline | Strictly increasing timestamps; invalid input is reported rather than reordered |
| Speed | `abs(next.pos - prev.pos) * 1000 / (next.at - prev.at)` |
| Stationary | 0 pos/s; light blue (`#38bdf8`), 1.8 px, not a warning |
| Normal movement | Inclusive minimum and maximum; light blue to yellow to orange, 1.8 px |
| Warning | Nonzero speed below minimum or speed above maximum; red (`#ef4444`), 3.3 px |
| Shared view preferences | `wrap` boolean; `pps` positive pixels/second or `null` for initial zoom |
| Editor state | Scroll time in milliseconds |

The effective minimum is capped at the maximum. If they coincide, the shared threshold is light blue. Positions are displayed without metadata transforms.

### Related Documents

- [README](README.md)
- [Contributing](CONTRIBUTING.md)

## Background

Raw JSON does not make motion speed or timing immediately visible. Long timelines need both continuous horizontal navigation and a wrapped overview. Users should not need to reconfigure their preferred view when switching files.

## Goals

- Preserve the source document and reflect text changes in the preview.
- Provide consistent speed classification at every zoom level and across row boundaries.
- Keep view preferences across editor sessions and VS Code restarts.
- Render long timelines without allocating a canvas for the entire file.

## Non-Goals

Graph editing, playback, device communication, and live synchronization between independent VS Code windows.

## Proposed Design

The extension host owns the text document, configuration, and shared preferences. Each webview owns interaction, layout, and rendering.

### Landscape

```mermaid
C4Context
  Person(user, "VS Code user")
  System(preview, "Funscript Preview", "Read-only timeline visualization")
  System_Ext(vscode, "VS Code", "Text documents, configuration, and extension storage")
  Rel(user, preview, "Navigates timeline")
  Rel(vscode, preview, "Supplies document and settings")
  Rel(preview, vscode, "Persists view preferences")
```

### Preview lifecycle and preferences

`extension.js` registers a custom text editor, validates the document, and delivers document/configuration messages. `webview-html.js` builds the webview shell with a restrictive content security policy and local resources. `view-preferences.js` owns shared preferences backed by `ExtensionContext.globalState` under `funscriptPreview.viewPreferences`.

The ready handshake sends configuration, preferences, and document data to the webview. Preference changes are merged and broadcast to other ready panels in the same extension host. Scroll time stays in webview state. Effective zoom may be constrained by document length or viewport size without overwriting the preferred zoom; reset stores `null`. Independent windows do not synchronize live.

#### Testing strategy

Preference tests verify reload, partial updates, reset, and invalid input handling. Manual checks cover opening, splitting, switching, and reopening editors.

### Timeline rendering and interaction

| Module | Responsibility |
| --- | --- |
| `media/model.js` | Parse and validate actions, classify speeds, clip segments, and calculate ticks |
| `media/layout.js` | Define viewport geometry and zoom bounds |
| `media/renderer.js` | Render the grid, visible segments, and action points |
| `media/preview.js` | Manage interaction, effective view state, messaging, and redraw scheduling |

In unwrapped mode, horizontal scrolling selects the time interval. In wrapped mode, rows share a time scale and vertical scrolling selects visible rows. The canvas is viewport-sized; a spacer establishes scroll extent. Binary search selects nearby action points, and interpolation clips the original segments at row boundaries without changing their speed classification. The Y axis stays at 0–100. Wheel zoom anchors to pointer time; wrapping retains chronological context as closely as row boundaries allow.

#### Testing strategy

Model and layout tests cover parsing, speed and threshold boundaries, stationary segments, clipping, search, row counts, ticks, and zoom bounds. Desktop rendering and input gestures require manual verification.

## Alternatives Considered

The implementation retains the existing dependency-free Canvas approach. No alternative renderer was evaluated in this refactor.

## Open Questions

- Desktop regression verification of the refactored webview remains pending. The previous v0.1.3 build was manually confirmed by the user.
