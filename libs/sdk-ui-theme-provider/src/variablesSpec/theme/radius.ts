// (C) 2026 GoodData Corporation

import { type ThemeDefinedCssVariable } from "../types.js";

export const radiusThemeVariables: ThemeDefinedCssVariable[] = [
    {
        type: "theme",
        variableName: "--gd-radius-control",
        themePath: ["radius", "control"],
        defaultValue: "3px",
    },
    {
        type: "theme",
        variableName: "--gd-radius-surface",
        themePath: ["radius", "surface"],
        defaultValue: "6px",
    },
    {
        type: "theme",
        variableName: "--gd-radius-surfaceLarge",
        themePath: ["radius", "surfaceLarge"],
        defaultValue: "16px",
    },
];
