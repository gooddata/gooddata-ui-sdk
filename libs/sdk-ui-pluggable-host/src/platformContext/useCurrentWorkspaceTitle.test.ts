// (C) 2026 GoodData Corporation

import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-base";
import { type IWorkspaceDescriptor } from "@gooddata/sdk-backend-spi";

import { useCurrentWorkspaceTitle } from "./useCurrentWorkspaceTitle.js";

function backendWithDescriptor(getDescriptor: () => Promise<IWorkspaceDescriptor>) {
    const backend = dummyBackend();
    vi.spyOn(backend, "workspace").mockImplementation((id) => ({
        ...dummyBackend().workspace(id),
        getDescriptor,
    }));
    return backend;
}

const descriptor = (title: string): IWorkspaceDescriptor => ({ id: "ws", title, description: "" });

describe("useCurrentWorkspaceTitle", () => {
    it("does not load without a workspace", () => {
        const { result } = renderHook(() => useCurrentWorkspaceTitle(dummyBackend(), undefined));

        expect(result.current.status).toBe("pending");
    });

    it("loads the title of the workspace", async () => {
        const backend = dummyBackend();

        const { result } = renderHook(() => useCurrentWorkspaceTitle(backend, "ws-1"));

        expect(result.current.status).toBe("loading");
        await waitFor(() => expect(result.current).toMatchObject({ status: "success", result: "Title" }));
    });

    it("ends in error and warns when the load fails", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const backend = backendWithDescriptor(() => Promise.reject(new Error("failed")));

        const { result } = renderHook(() => useCurrentWorkspaceTitle(backend, "ws-1"));

        await waitFor(() => expect(result.current.status).toBe("error"));
        expect(warn).toHaveBeenCalled();
        warn.mockRestore();
    });

    it("reports loading, not the previous title, right after the workspace changes", async () => {
        const backend = backendWithDescriptor(() => Promise.resolve(descriptor("First")));
        const { result, rerender } = renderHook(({ id }) => useCurrentWorkspaceTitle(backend, id), {
            initialProps: { id: "ws-1" },
        });
        await waitFor(() => expect(result.current).toMatchObject({ status: "success", result: "First" }));

        rerender({ id: "ws-2" });

        expect(result.current.status).toBe("loading");
    });

    it("loads again when the same workspace is visited after a failed load", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const getDescriptor = vi
            .fn<() => Promise<IWorkspaceDescriptor>>()
            .mockRejectedValueOnce(new Error("failed"))
            .mockResolvedValue(descriptor("Sales"));
        const backend = backendWithDescriptor(getDescriptor);
        const initialProps: { id: string | undefined } = { id: "ws-1" };
        const { result, rerender } = renderHook(({ id }) => useCurrentWorkspaceTitle(backend, id), {
            initialProps,
        });
        await waitFor(() => expect(result.current.status).toBe("error"));

        rerender({ id: undefined });
        rerender({ id: "ws-1" });

        expect(result.current.status).toBe("loading");
        await waitFor(() => expect(result.current).toMatchObject({ status: "success", result: "Sales" }));
        warn.mockRestore();
    });
});
