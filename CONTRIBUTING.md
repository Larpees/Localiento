<p align="center">
  <img src="public/icon.svg" width="64" height="64" alt="Localiento compass gear and campus map">
</p>

# Contributing to Localiento

Keep changes small enough to review. Describe which campus-map task they help
someone complete. Preserve the published map's names and IDs unless the change
is an intentional, reviewed correction.

## Local setup

```sh
bun install --frozen-lockfile
bun run setup
bun run dev
```

Open http://127.0.0.1:4173/. The preview binds to your computer only. It serves
`dist/`, which excludes the builder, original HTML, and editable scene.

`bun run setup` installs local hooks in Git's metadata directory, so they remain
active when switching branches. Configure your own Git name and email before
committing. Commit signing is optional; setup preserves your signing preferences.
A signing key is not needed to contribute.

If an earlier setup enabled signing in this clone and you want to turn it off:

```sh
git config --local commit.gpgsign false
```

This affects this clone only. Contributors who already sign commits can keep
doing so.

## Branches and commits

Start each feature or fix on its own branch:

```sh
git switch -c feat/your-feature
```

Run the checks, review the browser, then commit with a short Conventional Commits
message. Signed and unsigned commits are accepted.

The local hooks reject commits on `main` and pushes targeting `main`. They are
local safeguards in addition to the hosted protection on `main`. The repository
requires pull requests, including for administrators. Commit signing is optional.
Force pushes and branch deletion are disabled for `main`. Push feature branches and
open pull requests; do not push directly to `main`.

The initial feature stack is integrated into local `main`. Start independent
features from the updated `main`. When a change depends on an unmerged feature,
branch from that parent and identify the dependency in the pull request. Review
and integrate parents before their children.

Avoid mixing unrelated features or updating every branch to the latest tip just
to make their commit IDs match. Different branch tips are expected when each
branch represents one change.

## Pull request bodies

Follow the `/pr` format in the [pull request template](.github/pull_request_template.md).
Start Summary with the smallest diff sketch, tree, or diagram that explains the
change. Evidence compares the same behavior before and after using screenshots
or executed checks. Merge Danger states whether the change is a one-way or
two-way door and names its blast radius. Keep the body brief and omit preambles.

Keep each feature on its own branch. While earlier work awaits local review,
branches can build on that work. Identify the intended parent when opening a
pull request so its diff contains the relevant feature only.

## Editing campus data

Use [the map update workflow](docs/map-updates.md) for builder exports and map
corrections. Small room-label changes can be made in
[the canonical scene](data/sarmiento.scene.json). Keep stable IDs, assign rooms
to existing floor levels, rebuild, and inspect the result. Commit the source and
generated map together. Do not edit [compiled map data](public/map.json) directly.

Share the latest canonical scene with the map maintainer before their next
export so it includes any reviewed label changes made here.

## Checks

Documentation-only changes (the root guides and notices, `docs/`, and Markdown
templates under `.github/`) receive a lightweight
whitespace check in GitHub Actions. They skip dependency installation, browser
tests, building, and deployment. Check documentation links locally as well.
Any other changed file runs the full checks below. Manual workflow runs also
run the full checks and deploy when run on `main`.

For a documentation-only pull request, expect `Check changed files` to pass and
`Check and build` and `Deploy site` to be skipped. A skipped job is expected;
there is no need to cancel it manually. Changes to the workflow itself run the
full checks, even when accompanied by documentation edits.

```sh
bun run test
bun run test:browser
```

`bun run check` runs both. Browser tests use Playwright and Chromium. Install
Node.js for the Playwright CLI and run `bun x playwright install chromium` once
if its browser is missing. Tests start a separate local server on port 4174.

Unit tests verify source preservation, camera floor geometry, directory search,
and rejection of invalid compiled data. Browser tests cover destination and
floor selection, rotation, keyboard controls, mobile layouts, touch gestures,
loading recovery, and assets beneath a project URL path.

Review both desktop and phone widths, including long names and the selected
destination panel. Touch emulation does not replace checking a physical phone.
After an edit, run `bun run build` and refresh the preview.

## Design and copy

Keep the map prominent. Preserve the burgundy and neutral palette, readable
labels, and clear focus states. Use the existing fonts and avoid external font
requests. Keep controls accessible by keyboard and do not invent campus details.

Use plain language. Avoid em dashes and decorative emojis in documentation.
Describe Localiento through what visitors can do with the campus map.

The [SVG icon](public/icon.svg) is shared by the map, terms, and privacy pages.
Edit that asset once to update the header icons, favicons, and documentation.
Keep its burgundy accent aligned with the site palette. Check both small
favicon sizes and narrow headers after an icon change.

## Before publication

- Confirm that the public privacy and corrections contact is current and monitored.
- Review campus names, floor assignments, and locations with the map maintainer.
- Check the site on a physical phone as well as browser touch emulation.
- Run `bun run check` before integrating behavior changes.
- Review stacked changes against their intended parents and integrate them in order.
- Verify the repository's pull request protections and select GitHub Actions as the Pages source.
- Review the deployment impact before merging app changes to `main`; the Pages workflow publishes only `dist/` automatically.
