---
title: Prepare for GoodData.UI 12
description: Replace the legacy pivot table, the Mapbox geo chart, and other deprecated APIs before you upgrade to GoodData.UI 12.0.
category: Integrations / Platform
diataxis_type: howto
api_symbols:
  - "@gooddata/sdk-ui-pivot:PivotTableNext"
  - "@gooddata/sdk-ui-geo:GeoPushpinChart"
  - "@gooddata/sdk-ui-geo:GeoChart"
  - "@gooddata/sdk-ui-geo:GeoAreaChart"
related_pages:
  - /docs/integrations/platform/compatibility
  - /docs/visualisations/pivot-table
  - /docs/visualisations/geo-pushpin-chart
  - /docs/visualisations/geo-chart
  - /docs/visualisations/geo-area-chart
type: docs
weight: 102
section: Integrations
subsection: Platform
ai_generated_body: true
ai_generated_description: true
---

By the end of this page you will have replaced the components and APIs that GoodData.UI 12.0 removes. Version 12.0 is planned for the end of January 2027. Version 11.x keeps working as it does today, so make the changes there before you upgrade.

{{% alert color="warning" title="Removed in version 12.0" %}}
Version 12.0 removes the old `PivotTable`. `PivotTableNext` takes its place and is named `PivotTable`. The release also removes the Mapbox geo chart and every export marked `@deprecated` in version 11.x.
{{% /alert %}}

## Replace the legacy pivot table

The old `PivotTable` component will be removed. `PivotTableNext` takes its place and is named `PivotTable`.

On version 11.x, switch to `PivotTableNext`. It already supports transposition, text wrapping, pagination, cell selection, and accessibility settings. Import it from `@gooddata/sdk-ui-pivot` or from `@gooddata/sdk-ui-pivot/next`:

```tsx
import { PivotTableNext } from "@gooddata/sdk-ui-pivot/next";
```

`CorePivotTable` and the column-width helpers exported next to the old `PivotTable` are removed with it. The steps for moving a table over are in [Pivot table](../../../visualisations/pivot-table/#migrate-from-pivottable).

## Replace the Mapbox geo chart

`LegacyGeoPushpinChart` in `@gooddata/sdk-ui-geo` will be removed, together with everything tied to Mapbox:

- `MapboxTokenProvider`, `useMapboxToken`, `useMapboxTokenStrict`, `withMapboxToken`, and `enrichMapboxToken`
- the `mapboxToken` property
- the `ILegacyGeoPushpinChart*` and `LegacyGeoLegendPosition` types

Use `GeoPushpinChart`, `GeoAreaChart`, or `GeoChart`. They are built on MapLibre and don't need a Mapbox token. See [Geo pushpin chart](../../../visualisations/geo-pushpin-chart/#map-rendering).

## Replace deprecated APIs

Every export marked `@deprecated` in GoodData.UI 11.x will be removed. The ones you are most likely to meet:

- Default exports in `@gooddata/api-client-tiger`, `@gooddata/sdk-backend-tiger`, and `@gooddata/sdk-ui-web-components`. Switch to named imports:

  ```ts
  import { tigerFactory } from "@gooddata/sdk-backend-tiger";
  ```

- `TigerSpecificFunctions` in `@gooddata/sdk-backend-tiger`.
- `LegacyList`, `LegacyListItem`, `LegacyInvertableList`, `LegacyMultiSelectList`, `LegacySingleSelectList`, and their item components in `@gooddata/sdk-ui-kit`. Use `List`, `ListItem`, and `InvertableList`.

For the full list, search the [API reference](../../../api-reference/) of your current version for items marked Deprecated.

Make these changes while you are still on version 11.x, so the application is ready for features that require version 12.0.
