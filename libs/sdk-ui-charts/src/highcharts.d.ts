// (C) 2024-2026 GoodData Corporation

/* oxlint-disable no-barrel-files/no-barrel-files */

//Should be removed after this will be resolved https://github.com/highcharts/highcharts-react/issues/521
declare module "highcharts/esm/highcharts.js" {
    import Highcharts, { Chart, correctFloat, css, setOptions, wrap } from "highcharts";
    // oxlint-disable-next-line eslint/no-restricted-exports -- Match the third-party ESM module's default export.
    export default Highcharts;
    export { Chart, wrap, setOptions, css, correctFloat };
}
