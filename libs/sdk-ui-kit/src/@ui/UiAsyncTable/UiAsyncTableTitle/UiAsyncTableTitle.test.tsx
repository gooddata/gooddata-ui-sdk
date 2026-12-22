// (C) 2026 GoodData Corporation

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { compile } from "sass";
import { describe, expect, it } from "vitest";

import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import { UiAsyncTableTitle } from "./UiAsyncTableTitle.js";

function renderTitle(isWrapping?: boolean) {
    render(
        <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
            <UiAsyncTableTitle
                title="Documents"
                onSearch={() => {}}
                scrollToStart={() => {}}
                actions={[{ renderAction: () => <button>Create</button> }]}
                isWrapping={isWrapping}
            />
        </IntlProvider>,
    );
    return screen.getByRole("heading", { name: "Documents" }).parentElement;
}

describe("UiAsyncTableTitle", () => {
    it("wraps its search and actions onto further rows when asked to", () => {
        expect(renderTitle(true)).toHaveClass("gd-ui-kit-async-table__title--wrapping");
    });

    it.each([false, undefined])("keeps everything on one row when wrapping is %s", (isWrapping) => {
        expect(renderTitle(isWrapping)).not.toHaveClass("gd-ui-kit-async-table__title--wrapping");
    });

    it("lets the wrapping title's row break", () => {
        const { css } = compile(resolve(dirname(fileURLToPath(import.meta.url)), "../asyncTable.scss"));
        const rule = /\.gd-ui-kit-async-table__title--wrapping\s*\{([^}]*)\}/.exec(css);

        expect(rule?.[1]).toMatch(/flex-wrap:\s*wrap\s*;/);
    });
});
