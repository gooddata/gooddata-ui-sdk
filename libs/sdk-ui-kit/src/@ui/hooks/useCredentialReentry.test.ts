// (C) 2026 GoodData Corporation

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type ICredentialReentryOptions, useCredentialReentry } from "./useCredentialReentry.js";

const INITIAL = "jdbc:postgresql://db.example.com:5432/prod";
const CHANGED = "jdbc:postgresql://attacker.example.com:5432/prod";

const renderReentry = (initialProps: Partial<ICredentialReentryOptions> = {}) =>
    renderHook((props: ICredentialReentryOptions) => useCredentialReentry(props), {
        initialProps: {
            editMode: true,
            target: INITIAL,
            initialTarget: INITIAL,
            secrets: { password: undefined },
            ...initialProps,
        },
    });

describe("useCredentialReentry", () => {
    it("does not require secrets before the target changes", () => {
        const { result } = renderReentry();

        act(() => result.current.commit());

        expect(result.current.isTargetChanged).toBe(false);
        expect(result.current.isRequired).toBe(false);
    });

    it("does not react to a changed target until commit", () => {
        const { result, rerender } = renderReentry();

        rerender({
            editMode: true,
            target: CHANGED,
            initialTarget: INITIAL,
            secrets: { password: undefined },
        });

        expect(result.current.isRequired).toBe(false);
    });

    it("requires the missing secret after a committed target change", () => {
        const { result, rerender } = renderReentry();

        rerender({ editMode: true, target: CHANGED, initialTarget: INITIAL, secrets: { password: "" } });
        act(() => result.current.commit());

        expect(result.current.isTargetChanged).toBe(true);
        expect(result.current.isRequired).toBe(true);
        expect(result.current.isSecretMissing("password")).toBe(true);
    });

    it("requires the secrets after a backend rejection with an unchanged target", () => {
        const { result } = renderReentry();

        act(() => result.current.requireAgain());

        expect(result.current.isRequired).toBe(true);
        expect(result.current.isSecretMissing("password")).toBe(true);
    });

    it("does not require the secrets after a backend rejection outside edit mode", () => {
        const onTargetChange = vi.fn();
        const { result, rerender } = renderReentry({ editMode: false, onTargetChange });

        act(() => result.current.requireAgain());
        rerender({
            editMode: true,
            target: INITIAL,
            initialTarget: INITIAL,
            secrets: { password: undefined },
            onTargetChange,
        });

        expect(onTargetChange).not.toHaveBeenCalled();
        expect(result.current.isTargetChanged).toBe(false);
        expect(result.current.isRequired).toBe(false);
    });

    it("commits the target of the render after the commit request", () => {
        const { result, rerender } = renderReentry();
        const staleCommit = result.current.commit;

        act(() => {
            staleCommit();
            rerender({
                editMode: true,
                target: CHANGED,
                initialTarget: INITIAL,
                secrets: { password: undefined },
            });
        });

        expect(result.current.isRequired).toBe(true);
    });

    it("stops requiring secrets when the user types them", () => {
        const { result, rerender } = renderReentry();

        rerender({ editMode: true, target: CHANGED, initialTarget: INITIAL, secrets: { password: "" } });
        act(() => result.current.commit());
        rerender({ editMode: true, target: CHANGED, initialTarget: INITIAL, secrets: { password: "x" } });

        expect(result.current.isTargetChanged).toBe(true);
        expect(result.current.isRequired).toBe(false);
        expect(result.current.isSecretMissing("password")).toBe(false);
    });

    it("keeps requiring secrets when the target changes back", () => {
        const { result, rerender } = renderReentry();

        rerender({
            editMode: true,
            target: CHANGED,
            initialTarget: INITIAL,
            secrets: { password: undefined },
        });
        act(() => result.current.commit());
        rerender({
            editMode: true,
            target: INITIAL,
            initialTarget: INITIAL,
            secrets: { password: undefined },
        });
        act(() => result.current.commit());

        expect(result.current.isTargetChanged).toBe(true);
        expect(result.current.isRequired).toBe(true);
        expect(result.current.isSecretMissing("password")).toBe(true);
        let isValid = true;
        act(() => {
            isValid = result.current.validate();
        });
        expect(isValid).toBe(false);
    });

    it("uses and reports the target change of the caller", () => {
        const onTargetChange = vi.fn();
        const { result, rerender } = renderReentry({ hasTargetChanged: false, onTargetChange });

        rerender({
            editMode: true,
            target: CHANGED,
            initialTarget: INITIAL,
            secrets: { password: undefined },
            hasTargetChanged: false,
            onTargetChange,
        });
        act(() => result.current.commit());

        expect(onTargetChange).toHaveBeenCalledTimes(1);

        // A new form after a remount: the target is the initial one, the caller kept the change.
        const remounted = renderReentry({ hasTargetChanged: true, onTargetChange });
        act(() => remounted.result.current.commit());

        expect(remounted.result.current.isTargetChanged).toBe(true);
        expect(remounted.result.current.isRequired).toBe(true);
    });

    it("ignores the target change of the caller in create mode", () => {
        const { result } = renderReentry({ editMode: false, hasTargetChanged: true });

        act(() => result.current.commit());

        expect(result.current.isTargetChanged).toBe(false);
        expect(result.current.isRequired).toBe(false);
    });

    it("validate checks the current target without a commit", () => {
        const { result, rerender } = renderReentry();

        rerender({
            editMode: true,
            target: CHANGED,
            initialTarget: INITIAL,
            secrets: { password: undefined },
        });

        let isValid = true;
        act(() => {
            isValid = result.current.validate();
        });

        expect(isValid).toBe(false);
        expect(result.current.isRequired).toBe(true);
    });

    it("does not mark secrets of an authentication method that is not selected", () => {
        const { result, rerender } = renderReentry({ secrets: { token: undefined } });

        rerender({ editMode: true, target: CHANGED, initialTarget: INITIAL, secrets: { token: undefined } });
        act(() => result.current.commit());

        expect(result.current.isSecretMissing("token")).toBe(true);
        expect(result.current.isSecretMissing("clientSecret")).toBe(false);
    });

    it("does not require anything when the authentication method has no secrets", () => {
        const { result, rerender } = renderReentry({ secrets: {} });

        rerender({ editMode: true, target: CHANGED, initialTarget: INITIAL, secrets: {} });
        act(() => result.current.commit());

        expect(result.current.isTargetChanged).toBe(true);
        expect(result.current.isRequired).toBe(false);
    });

    it("never requires secrets in create mode or before the initial target loads", () => {
        const create = renderReentry({ editMode: false, target: CHANGED });
        act(() => create.result.current.commit());
        expect(create.result.current.isRequired).toBe(false);
        let isValid = false;
        act(() => {
            isValid = create.result.current.validate();
        });
        expect(isValid).toBe(true);

        const loading = renderReentry({ initialTarget: undefined, target: CHANGED });
        act(() => loading.result.current.commit());
        expect(loading.result.current.isRequired).toBe(false);
    });
});
