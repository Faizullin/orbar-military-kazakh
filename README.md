# Military Mapper

A web-based military mapping and tactical scenario planning application. Military Mapper lets commanders, staff officers, and training instructors build, share, and present tactical map situations — placing units, overlays, and topographic symbols on an interactive map to plan operations or run training exercises.

---

## What it does

### Tactical Scenarios
The core workflow revolves around **scenarios** — named map situations that capture unit positions, symbol overlays, and tactical context at a point in time. A scenario can represent a current operational picture, a planned maneuver, a historical battle, or a training exercise setup. Scenarios are stored in the database and shareable by link across a team.

### Military Symbology
Units on the map are rendered using **NATO APP-6 / MIL-STD-2525 standard military symbols** — the recognised symbology used by allied militaries on staff maps and in operational planning. Each unit icon communicates its type, size, affiliation, and status at a glance, following the same conventions used in real operations.

### Topographic Symbols
Beyond standard unit icons, Military Mapper supports a library of **custom topographic symbols** — terrain features, obstacles, infrastructure, and other map overlays that commanders annotate maps with. Each symbol is either:

- **FILE** — an uploaded image or SVG (e.g. a custom bridge, minefield, or obstacle icon)
- **EDITOR** — drawn directly in the built-in symbol editor

Symbols have thumbnails for quick browsing and file attachments for the full asset. The symbol library is managed through a dedicated admin interface.

### Map & Coordinates
The map engine supports multiple base layers and works with **MGRS (Military Grid Reference System)** coordinates — the grid system military operators use when referencing positions on a map, rather than civilian latitude/longitude. Built-in **measurement tools** allow users to measure distances and areas directly on the map, useful for planning movements, estimating ranges, or defining areas of operation.

### Story / Timeline Mode
A story mode allows a scenario to be presented as a **step-by-step progression** — advancing through time to show how a situation develops, how units move, or how an operation unfolds phase by phase. This is particularly useful for operational briefings and after-action reviews.

### Import & Export
Scenarios and symbol data can be imported from and exported to common formats, enabling interoperability with other military planning and mapping tools.

---

## Who it's for

| User | Use case |
|---|---|
| **Staff officers** | Build and share the current operational picture with the team |
| **Planners** | Sketch course-of-action overlays and maneuver plans |
| **Training instructors** | Set up exercise scenarios and walk students through a developing situation |
| **Analysts** | Document historical battles or reconstruct engagements for study |

---

## Relationship to orbat-mapper

Military Mapper is the **map-centric companion** to [orbat-mapper](https://github.com/orbat-mapper/orbat-mapper), which focuses on building and editing the **Order of Battle** — the hierarchical command structure of a force (who commands what). Where orbat-mapper answers *"who commands what?"*, Military Mapper answers *"where is everything, and what is happening?"* — placing the order of battle onto real terrain and adding the full tactical picture.

---

## Technology Stack

- **Framework**: Next.js 15+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **State Management**: Zustand
- **API**: tRPC (integrated with React Query)
- **Database**: Prisma with PostgreSQL
- **Authentication**: better-auth
- **UI Components**: shadcn/ui (Radix UI)
- **Mapping**: OpenLayers (`ol`)
- **Package Manager**: npm

---

## Getting started

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Set up the database (Prisma)
npx prisma generate
npx prisma migrate dev

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

---

## Project status

Early development. Core infrastructure — authentication, database, file storage, API layer, and symbol management — is in place. Map features and scenario editing are actively being built.
