// (C) 2024-2026 GoodData Corporation

import { resolve } from "node:path";

import { validateThemingInCssFile } from "@gooddata/sdk-ui-theme-provider/node";

const pathToCss = resolve("styles/css/main.css");
validateThemingInCssFile(pathToCss);
