---
name: cmd-update-project-docs
description: Refresh Duskmoon Web documentation or skills against current workspace paths, published package exports, and verified consumer examples.
---

# Refresh Duskmoon Web documentation

Use the requested family or files to scope the update. Treat versioned migration notes and historical reports as records of those revisions. Look up current routes, commands and versions in the related workspace manifest, package source, and tests.

- For installation and import instructions, choose the target Web release. Use [the package inventory](../../../docs/package-inventory.json) to identify distributions and their registries. Its recorded versions are historical. Confirm the exact version on each applicable registry (npm, Hex or crates.io), then check exports and peer dependencies in the published package and link to docs for that release.
- When refreshing all of `skills/`, compare the target release's public package families with the [consumer catalog](../../../skills/README.md). Fill gaps in the relevant guides and update their catalog entries. Keep repository workflows in the [development skills](../README.md).
- Copy each changed consumer skill, including its references, to a temporary directory outside the checkout. Check that its relative links resolve to files and heading anchors within that copy.
- For Phoenix, check the [getting started guide](../../../phoenix/apps/duskmoon_phoenix/guides/getting-started.md), the [renderer audit](../../../phoenix/docs/component-audit.md), and the HEEx `attr` and `slot` declarations. Describe native HEEx first and include the feature assets each optional integration needs.
- Build or type-check changed executable examples and run them when they demonstrate runtime behavior. For consumer examples, run these checks in a temporary project outside the workspace with the exact published dependencies installed. Verify claims about element registration, interaction or CSS in a browser on the relevant example, docs or Storybook page.
