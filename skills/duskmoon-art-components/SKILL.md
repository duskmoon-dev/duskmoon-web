---
name: duskmoon-art-components
description: Render Duskmoon CSS Art in React or Next.js using typed Art components, stylesheet imports, decorative accessibility, and interactive wrapper props.
---

# Duskmoon React Art

In an app with React and React DOM 19, install `@duskmoon-dev/art-components@2.7.1` and its peer `@duskmoon-dev/css-art@2.7.1`. Load `@duskmoon-dev/art-components/styles.css` once in the app entry or Next.js layout. That entry imports the CSS Art stylesheet.

```tsx
import { ArtMoon } from "@duskmoon-dev/art-components";

export function EmptySchedule({ allowMotion = false }) {
  return (
    <section aria-label="Schedule">
      <ArtMoon crescent glow={allowMotion} size="sm" />
      <h2>No upcoming events</h2>
      <a href="/events/new">Schedule an event</a>
    </section>
  );
}
```

Use art to support a specific message. Here the heading and next action work with the moon hidden. Enable glow only when the user's motion preference allows it. For an informative illustration use `decorative={false}` with `role="img"` and a localized `aria-label`.

The package also exports `ArtEclipse`, `ArtMountain`, `ArtSnowflake`, `ArtPlasmaBall`, `ArtCircularGallery`, `ArtCatStargazer`, `ArtFlowerAnimation`, `ArtColorSpin`, `ArtSynthwaveStarfield`, `ArtCsswitch` (also `ArtCSSwitch`), `ArtSnowballPreloader`, and `ArtGeminiInput`. Read each wrapper's props for variants and sizing. `ArtCircularGallery` accepts typed items with image source and title. Use meaningful image alternatives.

For interactive wrappers, name the actual input or textarea. Use a client component for callbacks in Next.js.

```tsx
"use client";

import { useState } from "react";
import { ArtPlasmaBall } from "@duskmoon-dev/art-components";

export function PlasmaSwitch() {
  const [powered, setPowered] = useState(false);
  return (
    <ArtPlasmaBall
      checked={powered}
      onCheckedChange={setPowered}
      inputProps={{ "aria-label": "Power the plasma ball" }}
    />
  );
}
```

Use `className`, `style`, and documented art custom properties for app-specific presentation. [React Art API and examples](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/packages/react/art-components)
