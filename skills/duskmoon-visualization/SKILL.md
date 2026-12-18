---
name: duskmoon-visualization
description: Render Duskmoon line, bar, scatter, heatmap, network and offline map charts in React, or compute chart geometry from the same inputs in a headless application.
---

# Duskmoon visualization

In a React 19 application, install the chart package alongside its React and React DOM peers. It includes the matching visualization core dependency.

```sh
npm install --save-exact @duskmoon-dev/visualization@2.7.1
```

## Select a view

Use bars to compare categories against zero, lines for change over time, scatter plots for relationships and a heatmap for a matrix. Preserve gaps in a line with `null` values. In a heatmap distinguish missing observations from measured zero. Use a map only when geography matters to the decision.

Give the chart a descriptive title, label units and keep the raw data disclosure reachable. Put the trend or comparison in words next to the chart. The components consume Core color variables when available. Use `chart.options.theme` for a scoped override and check the plot, legend and focus state in each supported mode.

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
  return (
    <figure>
      <DmVizBarChart chart={orders} height={240} />
      <figcaption>Orders rose from 12 on Monday to 19 on Tuesday.</figcaption>
    </figure>
  );
}
```

Omit `width` as above to let the chart measure its container after mounting. Supply a fixed width to render a sized chart on the server. Use stable series and datum IDs when refreshing data and update the summary with the displayed values. Listen to `onEvent` for interactions and write changes back to the matching prop when your app controls selection, hidden series or the viewport. Verify arrow-key inspection and Enter or Space selection.

The same entry exports `DmVizLineChart`, `DmVizScatterChart`, `DmVizHeatmap`, `DmVizNetworkGraph` and `DmVizMapChart`. Supply positioned nodes for a network graph and local GeoJSON features with stable IDs for an offline map. [Live chart gallery](https://duskmoon-dev.github.io/duskmoon-web/react/components/visualization/)

For a headless consumer, install `@duskmoon-dev/visualization-core@2.7.1` directly. Its root exports `layoutXY` and `layoutHeatmap` for computing chart geometry in Node.js. Phoenix applications can register the optional visualization hook for a LiveView. [Chart API](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/packages/react/visualization) · [Chart contract](https://github.com/duskmoon-dev/duskmoon-web/tree/v2.7.1/specs/visualization/v1) · [Phoenix hook guide](https://github.com/duskmoon-dev/duskmoon-web/blob/v2.7.1/docs/visualization-phoenix.md)
