// (C) 2025-2026 GoodData Corporation

import { browserEnv } from "./configurations/browser-env.js";
import { chaiFriendly } from "./configurations/chai-friendly.js";
import { env } from "./configurations/env.js";
import { eslint } from "./configurations/eslint.js";
import { esm } from "./configurations/esm.js";
import { header } from "./configurations/header.js";
import { ignore } from "./configurations/ignore.js";
import { importEsm } from "./configurations/import-esm.js";
import { importX } from "./configurations/import-x.js";
import { jsdoc } from "./configurations/jsdoc.js";
import { jsxA11y } from "./configurations/jsx-a11y.js";
import { noBarrelFiles } from "./configurations/no-barrel-files.js";
import { noOnlyTests } from "./configurations/no-only-tests.js";
import { playwright } from "./configurations/playwright.js";
import { reactHooks } from "./configurations/react-hooks.js";
import { react } from "./configurations/react.js";
import { regexp } from "./configurations/regexp.js";
import { sonarjs } from "./configurations/sonarjs.js";
import { storybook } from "./configurations/storybook.js";
import { testingLibraryDom, testingLibraryReact } from "./configurations/testing-library.js";
import { tsdoc } from "./configurations/tsdoc.js";
import { typescript } from "./configurations/typescript.js";
import { unicorn } from "./configurations/unicorn.js";
import { vitest } from "./configurations/vitest.js";
import { type IConfiguration } from "./types.js";

export const commonConfigurations: IConfiguration[] = [
    env,
    eslint,
    header,
    typescript,
    noBarrelFiles,
    importX,
    jsdoc,
    regexp,
    sonarjs,
    tsdoc,
    unicorn,
    ignore,
];

// please note, if you modify keys in the following array, please run `npm run update-package` in addition to `npm run build`
export const commonVariants: Record<string, IConfiguration[]> = {
    "browser-esm": [browserEnv, esm, importEsm], // for sdk-backend-tiger and sdk-embedding
    esm: [esm, importEsm], // used for this lib
    "esm-vitest": [esm, importEsm, vitest, noOnlyTests], // for @gooddata/util and most AAC libs
    "esm-vitest-rtl": [esm, importEsm, vitest, testingLibraryDom, noOnlyTests], // for @gooddata/util and MAQL language server
    react: [browserEnv, esm, react, reactHooks, jsxA11y], // for gdc-host-application
    "react-vitest": [browserEnv, esm, react, reactHooks, jsxA11y, vitest, noOnlyTests], // for gdc-ui libs
    "react-vitest-rtl": [
        browserEnv,
        esm,
        react,
        reactHooks,
        jsxA11y,
        vitest,
        testingLibraryReact,
        noOnlyTests,
    ], // for gdc-ui libs
    "esm-playwright": [browserEnv, esm, importEsm, playwright, chaiFriendly, noOnlyTests], // for gdc e2e libs
    "esm-react": [browserEnv, esm, react, reactHooks, jsxA11y, importEsm], // for most react libs
    "esm-react-storybook": [browserEnv, esm, react, reactHooks, jsxA11y, importEsm, storybook], // for sdk-ui-tests-storybook
    "esm-react-vitest": [browserEnv, esm, react, reactHooks, jsxA11y, importEsm, vitest, noOnlyTests], // for most sdk react libs with vitest
    "esm-react-vitest-rtl": [
        browserEnv,
        esm,
        react,
        reactHooks,
        jsxA11y,
        importEsm,
        vitest,
        testingLibraryReact,
        noOnlyTests,
    ], // for most sdk react libs with vitest
};

export const legacyVariants = { ...commonVariants };
export const flatVariants = { ...commonVariants };
