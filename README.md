# Localiento

An independent, student-built map of Bulacan State University's Sarmiento campus.
Find a building, room, bathroom, or campus place, select a floor, and explore the
campus from four views. Localiento opens directly onto the map.

Room selections highlight their recorded floor. The map is schematic and does
not provide exact indoor positions or walking directions.

## Preview locally

Use Bun 1.4.5 or a compatible newer version.

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://127.0.0.1:4173/. After editing, run `bun run build` in another terminal
and refresh the browser. Set `PORT` to use a different local port.

The site uses HTML, CSS, JavaScript, and self-hosted fonts. It has no runtime
package dependencies, accounts, or database. Bun compiles the map and copies the
public site to `dist/`. The local server serves that directory only.

## Map source

[The editable Sarmiento scene](data/sarmiento.scene.json) is the source of truth.
Its initial arrangement comes from the embedded scene in the preserved
[original map HTML](reference/index2.html). Browser-saved arrangements are not
part of that export.

Map updates come from [Campus Map Builder](https://github.com/Larpees/campus-map-builder).
See [the map update workflow](docs/map-updates.md). The public site has no map or
directory editing controls and does not read the builder's saved browser data.

## Checks and contributions

Read [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, signed commits, feature
branches, and browser checks. Work remains local until the maintainer finishes
the visual review. No deployment workflow is configured.

## Related project

[Buklat](https://larpees.github.io/Buklat/) is a student-written guide for incoming
IT and Data Science students, with a Sarmiento campus focus.

## Site notices

Visitors can read the [terms of use](public/terms.html) and
[privacy notice](public/privacy.html) from the map footer or About this map.
The notice distinguishes local search behavior from GitHub Pages hosting logs.
The public privacy and corrections contact must be filled in before publication.

## Attribution

The map compiler and parts of the renderer adapt Campus Map Builder by biiviid,
under its [MIT license](vendor/campus-map-builder/LICENSE). See
[third-party notices](THIRD_PARTY_NOTICES.md) for the toolkit and font sources.
The toolkit license does not automatically license user-authored campus data.

Localiento is unaffiliated with the university. Place names reflect the supplied
map and need confirmation on campus when accuracy matters.
