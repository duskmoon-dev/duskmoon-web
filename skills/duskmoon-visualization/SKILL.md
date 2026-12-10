---
name: duskmoon-visualization
description: Render Duskmoon line, bar, scatter, heatmap, network and offline map charts in React, or compute chart geometry from the same inputs in a headless application.
---

# Duskmoon visualization

In a React 19 application, install the chart package alongside its React and React DOM peers. It includes the matching visualization core dependency.

```sh
npm install --save-exact @duskmoon-dev/visualization@2.6.0
```

```tsx
import { DmVizBarChart, type BarInput } from "@duskmoon-dev/visualization";

const orders: BarInput = {
  kind: "bar",
  xAxis: { type: "category" },
  yAxis: { type: "numeric" },
  series: [{
    id: "orders", name: "Orders",
    data: [{ id: "mon", x: "Mon", y: 12 }, { id: "tue", x: "Tue", y: 19 }],
  }],
  options: { title: "Orders per day" },
};

export function OrderChart() {
  return <DmVizBarChart chart={orders} width={480} height={240} />;
}
```

Supply a fixed width to render a sized chart on the server. Omit it to let the chart measure its container after mounting. Use stable series and datum IDs when refreshing data. Listen to `onEvent` for interactions and write changes back to the matching prop when your app controls selection, hidden series or the viewport.

The same entry exports `DmVizLineChart`, `DmVizScatterChart`, `DmVizHeatmap`, `DmVizNetworkGraph` and `DmVizMapChart`. Supply positioned nodes for a network graph and local GeoJSON features with stable IDs for an offline map. [Live chart gallery](https://duskmoon-dev.github.io/duskmoon-web/react/components/visualization/)

For a headless consumer, install `@duskmoon-dev/visualization-core@2.6.0` directly. Its root exports `layoutXY` and `layoutHeatmap` for computing chart geometry in Node.js. Phoenix applications can register the optional visualization hook for a LiveView. [Chart API](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.6.0/packages/react/visualization) · [Chart contract](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.6.0/specs/visualization/v1) · [Phoenix hook guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.6.0/docs/visualization-phoenix.md)
