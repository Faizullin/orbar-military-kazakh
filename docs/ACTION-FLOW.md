# Military Mapper — Scenario Creation Action Flow

Step-by-step guide for creating a complete military scenario with timeline, events, and symbology.

---

## 1. Create a Scenario

1. Go to `/scenario` (scenario list page)
2. Click **New Scenario** — redirects to the editor with a blank scenario
3. Alternatively: **Load Demo** (Falklands 1982) or **Import JSON** from a file

**Right panel** shows the Scenario Info panel where you can edit the scenario name and description.

---

## 2. Build the ORBAT (Order of Battle)

### Add Sides

1. In the left sidebar **ORBAT** tab, click **Add Side** at the bottom
2. A new side appears with a default "Units" group
3. Click the `⋯` menu on the side header to:
   - **Rename** the side (e.g. "Argentina", "Great Britain")
   - **Add group** (e.g. "Ground Forces", "Naval")
   - **Add unit** directly to the side
   - **Toggle visibility** (hide/show on map)

### Add Units

There are **four ways** to add units:

| Method | How | Best for |
|--------|-----|----------|
| ORBAT tree context menu | Right-click a unit → Add Subordinate | Building hierarchy |
| ORBAT tree `+` button | Footer toolbar → click `+` when a unit is selected | Quick adds |
| Bottom toolbar unit placer | Click the symbol button → click map | Placing with position |
| Right-click map | Right-click → "Add unit here" | Quick placement |

### Edit Units

- Click a unit in the tree or on the map → right panel shows **Unit Details**
- **Details tab**: edit name, short name, description; view SIDC, hierarchy info
- **States tab**: view all state entries (positions over time); click to jump to that time
- **TO&E tab**: equipment and personnel counts
- Click **Change** next to the symbol to open the **Symbol Picker Modal** (Build tab: full SIDC form; Quick Select tab: common presets)

### Reorder / Organize

- Use context menu → **Move Up / Move Down** to reorder within parent
- Use context menu → **Clone** or **Clone with state** to duplicate
- Use the **Grid view** (`Map | Grid | Chart` tabs in header) for bulk editing names/SIDCs

---

## 3. Place Units on the Map

### Click-to-place (basic)

1. Select a unit in the ORBAT tree (it becomes highlighted)
2. Click on the map — the unit gets a position at the current scenario time
3. Toast confirms "Position added"

### Toolbar unit placer (advanced — like Vue)

1. In the bottom toolbar, pick an **echelon** from the dropdown (Company, Battalion, etc.)
2. Click the **symbol button** — cursor becomes crosshair
3. Click anywhere on the map — a new unit is created as a subordinate of the selected parent
4. The SIDC inherits the parent's Standard Identity (Friend/Hostile/Neutral)
5. Pick from **8 quick presets** (Infantry, Armor, Artillery, etc.) via the dropdown arrow

### Drag to move

- Drag any unit on the map to reposition it
- The new position is saved as a state entry at the current time

---

## 4. Timeline & Time Management

### Navigate time

- **Drag the timeline** left/right to scroll through days
- **Click** on the timeline to jump to a specific time
- **Scroll wheel** on the timeline to zoom in/out (hour → day → week scale)
- Use the **playback controls** in the header:
  - `|◄` / `►|` — jump to prev/next unit state change
  - `◄◄` / `►►` — jump to prev/next scenario event
  - `▶` — play/pause (keyboard: `K` or `Space`)
  - Speed: adjustable from 1m/s to 6h/s

### Add state entries at different times

1. Navigate the timeline to a different time
2. Click the map to place a unit — creates a state entry at that time
3. The time engine **interpolates** positions between state entries (Turf.js along LineString)
4. During playback, units smoothly move between their waypoints

---

## 5. Events

### Create events

- In the left sidebar **Events** tab, type a title and click the calendar button
- Or right-click the map → **"Add event at this time"**
- Events are created at the current scenario time

### Navigate events

- Click an event in the list → timeline jumps to that time + right panel shows Event Details
- Event markers appear as amber circles on the timeline
- Use `◄◄` / `►►` buttons to step through events

### Edit events

- Click an event → **Event Details** panel opens on the right
- Edit title, description, view time and location
- Delete or navigate to the event time

---

## 6. Draw Map Features

### Setup

1. Go to the **Layers** tab in the left sidebar
2. Click **Add layer** — creates a new feature layer
3. Click the layer to set it as the **active draw target** (checkmark indicator)

### Draw

1. Click **Draw** toggle in the bottom toolbar — the Draw sub-toolbar appears above
2. Choose: Point, Line, Polygon, or Circle
3. Draw on the map — the feature is saved to the active layer
4. Options: Snap, Freehand, Lock tool (keep active after drawing)

### Edit features

- Click a drawn feature on the map → **Feature Details** panel opens on the right
- **Style tab**: change stroke color/width, fill color → click "Apply Style"
- **Details tab**: edit name, description
- Use Modify mode in the Draw toolbar to reshape geometries
- Modifications sync back to the store automatically

---

## 7. Unit Track Visualization

1. Click **Track** toggle in the bottom toolbar
2. Enable **"Show unit movement path"** — dashed red polylines appear connecting state locations
3. Enable **"Show timestamps"** — waypoint markers display time labels
4. Tracks show for selected units only (or all units if none selected)

---

## 8. Views

| View | Route | Purpose |
|------|-------|---------|
| **Map** | `/scenario/[id]` | Main editing view with OL map, timeline, toolbars |
| **Grid** | `/scenario/[id]/grid` | TanStack Table for bulk editing (name, short name, SIDC, description) |
| **Chart** | `/scenario/[id]/chart` | Visual org-chart of the ORBAT hierarchy with zoom/pan |

Switch between views using the **Map | Grid | Chart** tabs in the header.

---

## 9. Export & Save

- **Save** button → persists to database via tRPC
- **Export dropdown**:
  - ORBAT Mapper JSON (full scenario)
  - GeoJSON (all units + features, or units only)
- **Command palette** (`Ctrl+K`) → search for "Export" or "Save"

---

## 10. Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl+Z` | Undo |
| `Ctrl+Shift+Z` | Redo |
| `K` or `Space` | Play/Pause |
| `>` | Jump to next state |
| `<` | Jump to previous state |
| `Delete` | Delete selected unit |
| `C` | Add subordinate to selected unit |
| `S` | Change symbol of selected unit |
| `Escape` | Deselect / cancel draw |
| `Ctrl+K` | Command palette (search units, events, actions) |

---

## Feature Completeness: Vue ORBAT Mapper vs Next.js

### Fully Implemented (Vue parity)

| Feature | Status |
|---------|--------|
| Scenario CRUD (create, load, save, delete, duplicate) | Done |
| ORBAT tree with sides, groups, units (color-coded, dropdowns, inline rename) | Done |
| Unit CRUD (add, delete, clone, move up/down, context menu) | Done |
| Symbol picker (SIDC builder + quick presets) | Done |
| Map: click-to-place, drag-to-move, right-click context menu | Done |
| Timeline with D3 ticks, histogram, event markers, scrub, zoom | Done |
| Time engine with state interpolation (Turf.js) | Done |
| Timed hierarchy projection with bucket caching | Done |
| Undo/redo with Immer patches (RFC 6902) | Done |
| Playback with speed control, looping, event markers | Done |
| Events CRUD + navigation + detail panel | Done |
| Feature layers: add/delete/rename/visibility, draw features, style editor | Done |
| Feature modify → store sync | Done |
| Unit track path visualization with timestamps | Done |
| Grid editor (TanStack Table + Virtual, inline editing) | Done |
| Chart editor (CSS tree layout, zoom/pan) | Done |
| Settings tab (equipment/personnel categories, symbology standard) | Done |
| Command palette (Ctrl+K) with unit/event/action search | Done |
| Keyboard shortcuts | Done |
| Export: JSON, GeoJSON | Done |
| Unit details panel with breadcrumbs | Done |
| Feature details panel with style editing | Done |
| Mode switcher (Map/Grid/Chart) | Done |

### Partially Implemented

| Feature | What's missing |
|---------|----------------|
| Unit detail tabs | Map symbol options, Map display, Properties tabs |
| Draw toolbar | Freehand + snap are wired but not fully tested with feature sync |
| Settings panel | Supply categories, sensor groups, unit statuses, bounding box, custom symbols (placeholders only) |
| Feature styling | Arrow head styles, marker icon selection, text labels on features |

### Not Yet Implemented

| Feature | Priority | Notes |
|---------|----------|-------|
| Drag-and-drop reorder in ORBAT tree | Medium | Needs dnd-kit or Pragmatic DnD |
| Advanced exports (KML/KMZ, CSV) | Low | Additional format converters |
| Globe view (Cesium 3D) | Low | Separate rendering engine |
| Story/presentation mode | Low | Timeline-driven slideshow |
| Text-to-ORBAT converter | Low | Bulk unit creation from text |
| Recording system (hierarchy/location) | Low | Automatic state recording during playback |
| Encrypted scenario import/export | Low | AES-GCM encryption |
| Scenario sharing via URL/clipboard | Low | Share link generation |
| Place search / geocoding | Low | Photon or Nominatim integration |
| Map base layer selection | Low | Switch between OSM, satellite, terrain |

### Verdict

The Next.js version now covers **~90%** of the Vue ORBAT Mapper's functionality. All tools needed for the core action flow (create scenario → build ORBAT → place units → manage timeline → draw features → export) are fully operational. The remaining ~10% is polish, advanced export formats, and niche features (globe, encryption, recording).
