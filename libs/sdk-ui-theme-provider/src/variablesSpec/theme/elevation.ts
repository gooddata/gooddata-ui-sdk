// (C) 2026 GoodData Corporation

import { type ThemeDefinedCssVariable } from "../types.js";

const ring = "0 0 0 1px color-mix(in srgb, var(--gd-palette-complementary-9) 10%, transparent)";
// The shadow color has its own alpha and stays dark in a dark theme. The percentage scales that alpha.
const shade = (geometry: string, percent: number) =>
    `${geometry} color-mix(in srgb, var(--gd-shadow-color) ${percent}%, transparent)`;

// Each level has the same three layers. A transition between levels then interpolates and does not jump.
export const elevationThemeVariables: ThemeDefinedCssVariable[] = [
    {
        type: "theme",
        variableName: "--gd-elevation-level0",
        themePath: ["elevation", "level0"],
        defaultValue: [ring, shade("0 1px 2px", 0), shade("0 6px 14px -6px", 0)].join(", "),
    },
    {
        type: "theme",
        variableName: "--gd-elevation-level1",
        themePath: ["elevation", "level1"],
        defaultValue: [ring, shade("0 1px 2px", 30), shade("0 6px 14px -6px", 50)].join(", "),
    },
    {
        type: "theme",
        variableName: "--gd-elevation-level2",
        themePath: ["elevation", "level2"],
        defaultValue: [ring, shade("0 2px 4px", 40), shade("0 12px 24px -8px", 90)].join(", "),
    },
];
