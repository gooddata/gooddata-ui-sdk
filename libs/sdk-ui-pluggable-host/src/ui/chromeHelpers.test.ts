// (C) 2026 GoodData Corporation

// @vitest-environment node

import { type KeyboardEvent, type MouseEvent } from "react";

import { describe, expect, it } from "vitest";

import {
    type ILocalPluggableApplicationRegistryItemV1,
    type PluggableApplicationRegistryItem,
} from "@gooddata/sdk-model";
import { type EmbeddingMode, type IPlatformContext } from "@gooddata/sdk-pluggable-application-model";
import { type IHeaderMenuItem } from "@gooddata/sdk-ui-kit";

import {
    getChatOpensAs,
    getWorkspaceSwitchPath,
    isBrowserHandledMenuClick,
    isModifiedClick,
    isPlainLeftClick,
} from "./chromeHelpers.js";

function clickEvent(overrides: Partial<MouseEvent<Element>> = {}): MouseEvent<Element> {
    return {
        defaultPrevented: false,
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        ...overrides,
    } as MouseEvent<Element>;
}

describe("isPlainLeftClick", () => {
    it("accepts a left click with no modifier held", () => {
        expect(isPlainLeftClick(clickEvent())).toBe(true);
    });

    it.each([
        ["another handler already took the click", { defaultPrevented: true }],
        ["the middle button was used", { button: 1 }],
        ["the right button was used", { button: 2 }],
        ["Cmd was held", { metaKey: true }],
        ["Ctrl was held", { ctrlKey: true }],
        ["Shift was held", { shiftKey: true }],
        ["Alt was held", { altKey: true }],
    ])("returns false when %s", (_case, overrides) => {
        expect(isPlainLeftClick(clickEvent(overrides))).toBe(false);
    });
});

describe("isModifiedClick", () => {
    it("is false for a left click with no modifier held", () => {
        expect(isModifiedClick(clickEvent())).toBe(false);
    });

    it("ignores whether another handler already took the click", () => {
        expect(isModifiedClick(clickEvent({ defaultPrevented: true }))).toBe(false);
    });

    it.each([
        ["the middle button was used", { button: 1 }],
        ["the right button was used", { button: 2 }],
        ["Cmd was held", { metaKey: true }],
        ["Ctrl was held", { ctrlKey: true }],
        ["Shift was held", { shiftKey: true }],
        ["Alt was held", { altKey: true }],
    ])("is true when %s", (_case, overrides) => {
        expect(isModifiedClick(clickEvent(overrides))).toBe(true);
    });
});

describe("isBrowserHandledMenuClick", () => {
    const link: IHeaderMenuItem = { key: "dashboards", href: "/workspace/ws-1/dashboards" };
    const action: IHeaderMenuItem = { key: "logout" };

    function keyboardActivation(): KeyboardEvent<Element> {
        // HeaderAccount prevents the default before it reports the activation.
        return { key: "Enter", defaultPrevented: true } as KeyboardEvent<Element>;
    }

    it("leaves a Cmd-click on a link to the browser", () => {
        expect(isBrowserHandledMenuClick(link, clickEvent({ metaKey: true }))).toBe(true);
    });

    it("leaves a middle-button click on a link to the browser", () => {
        expect(isBrowserHandledMenuClick(link, clickEvent({ button: 1 }))).toBe(true);
    });

    it("leaves a Cmd-click to the browser even when another handler already took the click", () => {
        const event = clickEvent({ metaKey: true, defaultPrevented: true });
        expect(isBrowserHandledMenuClick(link, event)).toBe(true);
    });

    it("keeps a plain click on a link for the host", () => {
        expect(isBrowserHandledMenuClick(link, clickEvent())).toBe(false);
    });

    it("keeps a Cmd-click on an item without href for the host", () => {
        expect(isBrowserHandledMenuClick(action, clickEvent({ metaKey: true }))).toBe(false);
    });

    it("keeps keyboard activation for the host", () => {
        expect(isBrowserHandledMenuClick(link, keyboardActivation())).toBe(false);
    });

    it("keeps a call without an event for the host", () => {
        expect(isBrowserHandledMenuClick(link, undefined)).toBe(false);
    });
});

function context(overrides: Partial<IPlatformContext> = {}): IPlatformContext {
    const userSettings = {
        userId: "test-user",
        locale: "en-US",
        separators: { thousand: ",", decimal: "." },
    };
    return {
        version: "1.0",
        auth: { type: "contextDeferred" as const },
        user: {
            login: "test@example.com",
            ref: { identifier: "test-user", type: "user" },
        },
        userSettings,
        settings: userSettings,
        whiteLabeling: undefined,
        embeddingMode: "none" as EmbeddingMode,
        currentWorkspaceId: "old-workspace",
        ...overrides,
    };
}

function localApp(
    overrides: Partial<ILocalPluggableApplicationRegistryItemV1> = {},
): ILocalPluggableApplicationRegistryItemV1 {
    return {
        apiVersion: "1.0",
        id: "gdc-publisher",
        title: "Reports",
        applicationScope: "workspace",
        menuOrder: 20,
        local: { routeBase: "/reports" },
        ...overrides,
    };
}

describe("getWorkspaceSwitchPath", () => {
    const publisher = localApp();
    const aiHub = localApp({
        id: "gdc-ai-hub",
        title: "AI Hub",
        applicationScope: "organization",
        local: { routeBase: "/ai-hub" },
    });
    const apps: PluggableApplicationRegistryItem[] = [publisher, aiHub];

    it("drops the object id of the workspace the object belongs to", () => {
        const path = getWorkspaceSwitchPath(
            "/workspace/old-workspace/reports/report/document-id",
            "new-workspace",
            apps,
            context(),
        );

        expect(path).toBe("/workspace/new-workspace/reports");
    });

    it("drops an application screen the host cannot tell from an object id", () => {
        const path = getWorkspaceSwitchPath(
            "/workspace/old-workspace/reports/templates",
            "new-workspace",
            apps,
            context(),
        );

        expect(path).toBe("/workspace/new-workspace/reports");
    });

    it("lands on the application the user is in", () => {
        const path = getWorkspaceSwitchPath(
            "/workspace/old-workspace/reports",
            "new-workspace",
            apps,
            context(),
        );

        expect(path).toBe("/workspace/new-workspace/reports");
    });

    it("swaps the workspace when no workspace application claims the path", () => {
        const path = getWorkspaceSwitchPath("/workspace/old-workspace", "new-workspace", apps, context());

        expect(path).toBe("/workspace/new-workspace");
    });

    it("swaps the workspace when the active application is organization scoped", () => {
        const path = getWorkspaceSwitchPath(
            "/organization/ai-hub/chat",
            "new-workspace",
            apps,
            context({ currentWorkspaceId: undefined }),
        );

        expect(path).toBe("/workspace/new-workspace");
    });
});

describe("getChatOpensAs", () => {
    it.each([
        [true, "docked", "panel"],
        [true, "fullscreen", "dialog"],
        [false, "docked", "dialog"],
        [false, "fullscreen", "dialog"],
    ] as const)("enablePanel=%s mode=%s opens as %s", (enablePanel, mode, expected) => {
        expect(getChatOpensAs(enablePanel, mode)).toBe(expected);
    });
});
