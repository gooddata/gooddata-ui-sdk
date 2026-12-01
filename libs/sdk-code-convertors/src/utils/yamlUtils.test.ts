// (C) 2023-2026 GoodData Corporation

import { describe, expect, it } from "vitest";
import { Document, parse } from "yaml";

import { CoreErrorCode, type ICoreError } from "./errors.js";
import {
    createFilterContextItemKeyName,
    createFilterItemKeyName,
    getIdentifier,
    pythonReadableYaml,
} from "./yamlUtils.js";

describe("yamlUtils", () => {
    describe("pythonReadableYaml", () => {
        const written = (value: string) => new Document({ value }, pythonReadableYaml).toString().trimEnd();

        // Each value is what PyYAML's `yaml.safe_load` makes of it written plain.
        it.each([
            "2025-08-14",
            "2025-08-14 09:30:15",
            "2025-08-14T09:30:15",
            "2025-8-4 9:30:15",
            "2025-08-14 09:30:15.5",
            "2025-08-14 09:30:15Z",
            "2025-08-14 09:30:15+01:00",
            "2025-13-45",
        ])("quotes %s, which PyYAML reads as a date", (value) => {
            expect(written(value)).toBe(`value: "${value}"`);
            expect(parse(written(value))).toEqual({ value });
        });

        it.each([
            "2025-3",
            "2025-08",
            "2025-33",
            "2025-8-14",
            "2025-08-14 09",
            "2025-08-14 09:30",
            "2025-08-14 9:3:15",
            "2025-08-14x",
        ])("writes %s plain, which PyYAML reads as text", (value) => {
            expect(written(value)).toBe(`value: ${value}`);
        });

        it("keeps a date in a key or a list as text too", () => {
            expect(new Document({ "2025-08-14": ["2025-08-15"] }, pythonReadableYaml).toString()).toBe(
                '"2025-08-14":\n  - "2025-08-15"\n',
            );
        });
    });

    describe("getIdentifier", () => {
        it("should return localIdentifier for localIdRef", () => {
            expect(getIdentifier({ localIdentifier: "foo" })).toBe("foo");
        });

        it("should throw error with context when reference type is not supported", () => {
            const context = { type: "test", path: ["root"] };
            let error: ICoreError | undefined;
            try {
                getIdentifier({ uri: "/foo" }, true, context);
            } catch (err: unknown) {
                error = err as ICoreError;
            }
            expect(error).toBeDefined();
            expect(error?.code).toBe(CoreErrorCode.ReferenceTypeNotSupported);
            expect(error?.context).toEqual(context);
            expect(error?.message).toContain("in: root");
        });
    });

    describe("createFilterContextItemKeyName", () => {
        it("should throw error with context for unsupported item", () => {
            const context = { type: "test", path: ["dashboard"] };
            let error: ICoreError | undefined;
            try {
                // @ts-expect-error - passing invalid item
                createFilterContextItemKeyName({ unknown: "item" }, "date", context);
            } catch (err: unknown) {
                error = err as ICoreError;
            }
            expect(error).toBeDefined();
            expect(error?.code).toBe(CoreErrorCode.ItemNotSupported);
            expect(error?.context).toEqual(context);
            expect(error?.message).toContain("in: dashboard");
        });

        it("should propagate context to getIdentifier in date filter", () => {
            const context = { type: "test", path: ["dashboard"] };
            const item: any = {
                dateFilter: {
                    dataSet: { uri: "/foo" }, // invalid for getIdentifier
                    granularity: "GDC.time.year",
                },
            };
            let error: ICoreError | undefined;
            try {
                createFilterContextItemKeyName(item, "date", context);
            } catch (err: unknown) {
                error = err as ICoreError;
            }
            expect(error).toBeDefined();
            expect(error?.context?.path).toEqual(["dashboard", "dateFilter", "dataSet"]);
        });
    });

    describe("createFilterItemKeyName", () => {
        it("should throw error with context for unsupported item", () => {
            const context = { type: "test", path: ["filter"] };
            let error: ICoreError | undefined;
            try {
                // @ts-expect-error - passing invalid item
                createFilterItemKeyName({ unknown: "item" }, "date", context);
            } catch (err: unknown) {
                error = err as ICoreError;
            }
            expect(error).toBeDefined();
            expect(error?.code).toBe(CoreErrorCode.ItemNotSupported);
            expect(error?.context).toEqual(context);
            expect(error?.message).toContain("in: filter");
        });

        it("should propagate context to getIdentifier in absolute date filter", () => {
            const context = { type: "test", path: ["filter"] };
            const item: any = {
                absoluteDateFilter: {
                    dataSet: { uri: "/foo" }, // invalid for getIdentifier
                },
            };
            let error: ICoreError | undefined;
            try {
                createFilterItemKeyName(item, "date", context);
            } catch (err: unknown) {
                error = err as ICoreError;
            }
            expect(error).toBeDefined();
            expect(error?.context?.path).toEqual(["filter", "absoluteDateFilter", "dataSet"]);
        });
    });
});
