// (C) 2024-2026 GoodData Corporation

import path from "node:path";

import { generateDefaultScssThemeFile } from "@gooddata/sdk-ui-theme-provider/node";

const pathToGeneratedScssFile = path.resolve("src/@ui/defaultTheme.scss");

generateDefaultScssThemeFile(pathToGeneratedScssFile);
