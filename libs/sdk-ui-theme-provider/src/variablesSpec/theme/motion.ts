// (C) 2026 GoodData Corporation

import { type ThemeDefinedCssVariable } from "../types.js";

export const motionThemeVariables: ThemeDefinedCssVariable[] = [
    {
        type: "theme",
        variableName: "--gd-motion-duration-fast",
        themePath: ["motion", "duration", "fast"],
        defaultValue: "80ms",
    },
    {
        type: "theme",
        variableName: "--gd-motion-duration-expand",
        themePath: ["motion", "duration", "expand"],
        defaultValue: "240ms",
    },
    {
        type: "theme",
        variableName: "--gd-motion-duration-step",
        themePath: ["motion", "duration", "step"],
        defaultValue: "32ms",
    },
    {
        type: "theme",
        variableName: "--gd-motion-easing-out",
        themePath: ["motion", "easing", "out"],
        defaultValue: "cubic-bezier(0.32, 0.72, 0, 1)",
    },
    {
        type: "theme",
        variableName: "--gd-motion-pressScale-control",
        themePath: ["motion", "pressScale", "control"],
        defaultValue: "0.97",
    },
    {
        type: "theme",
        variableName: "--gd-motion-pressScale-row",
        themePath: ["motion", "pressScale", "row"],
        defaultValue: "0.99",
    },
    {
        type: "theme",
        variableName: "--gd-motion-pressScale-card",
        themePath: ["motion", "pressScale", "card"],
        defaultValue: "0.995",
    },
];
