# Localiento implementation

## Accepted scope

Confirmed with the maintainer on December 11, 2026. Localiento is a read-only
Sarmiento campus map for new students. The map opens first. Visitors can search
destinations, select buildings and floors, rotate, pan, zoom, and reset the view.
Buklat is a related student guide. There are no visitor editing controls.

Use the embedded arrangement from the original HTML until a newer builder export
is supplied. Keep all development local until the maintainer reviews the site.

## Structure chosen before implementation

Two approaches were considered:

1. Embed the reference viewer in an iframe and restyle its shell. This leaves two
   interfaces and makes Localiento's search and selection depend on messages
   between documents.
2. Compile the scene and adapt the reference SVG viewer directly. One application
   owns selection, and the renderer handles geometry and camera movement.

Use the second approach. Preserve the toolkit's compiled format and avoid a
framework or database. Bun runs development, compilation, tests, and the build.

| Module | Responsibility |
| --- | --- |
| `data/sarmiento.scene.json` | Canonical editable map, scene version 2 |
| `vendor/campus-map-builder/` | Pinned upstream compiler, parser, and MIT notice |
| `scripts/compile-map.mjs` | Compile the canonical scene into public map data |
| `public/map.json` | Replaceable generated viewer data, version 1 |
| `public/map-data.js` | Validate compiled data and search its directory |
| `public/map.js` | SVG geometry, labels, highlighting, pan, zoom, and camera |
| `public/app.js` | Search, destination panel, selected place and floor |
| `public/styles.css` | Desktop map and sidebar, mobile collapsible panel |
| `scripts/build.mjs` | Assemble only public assets and license notices |
| `scripts/serve.mjs` | Local preview of the built site |

The application owns `{ owner, level, room }`. Owner is a temporary array index
inside one compiled map. Stable building and room IDs remain in the scene and
compiled directory. The renderer receives selection through
`setSelection(owner, level, room)` and reports clicks through `onSelect(owner)`.
It owns the camera angle and viewport. Search reads the published directory;
browser storage never overrides map data.

## Visual plan

The real map is the focal object. Retain the builder's burgundy accent and gray
map surfaces, with a plain Localiento wordmark. Desktop has the map beside a
destination panel. Mobile uses a collapsible panel below the map, with search
always available. Selection highlights a building floor and shows its published
directory. Do not invent room geometry, directions, or campus information.

Stageshow's hierarchy, spacing, restrained color, and compact-layout guidance
apply to the working interface. Its fictional content, illustration kit, and
cursor choreography do not belong in the live map.

## Verification

Check scene compilation and directory preservation, invalid map rejection,
room search, floor selection across all four camera views, browser rendering,
keyboard navigation, touch pan and pinch, narrow layouts, and loading failure.
Verify commit signatures. Publish nothing during local review.

## Local verification results

On December 11, 2026, `bun run check` passed six data tests and seven Chromium
browser tests. These include emulated touch pinch and pan, basement highlighting,
320px portrait and 667px landscape layouts, and loading recovery. Desktop and
phone screenshots were inspected. The toolkit's smoke suite also passed with
the local compiler modification. Its checkout requires LF endings for the
standalone bundle fixture comparison on Windows.

The source and directory names are preserved. Campus accuracy and physical-phone
behavior have not been independently verified. Offline installation is outside
this first release.
