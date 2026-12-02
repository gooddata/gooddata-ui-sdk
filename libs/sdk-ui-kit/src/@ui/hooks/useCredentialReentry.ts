// (C) 2026 GoodData Corporation

import { useCallback, useEffect, useState } from "react";

/**
 * Input of {@link useCredentialReentry}.
 *
 * @internal
 */
export interface ICredentialReentryOptions {
    /**
     * Only an existing object (data source, destination, provider) has stored secrets that can leak, so
     * the check runs in edit mode only.
     */
    editMode: boolean;
    /**
     * Describes where the stored secrets are sent, built from the current form values.
     *
     * @remarks
     * Use the connection URL that the form sends in the test connection request, so that a new field
     * which changes the URL is covered automatically.
     */
    target: string;
    /**
     * The same description built from the values loaded from the backend. Undefined until they load.
     */
    initialTarget: string | undefined;
    /**
     * Secrets of the active authentication method, by field name. An empty value is a missing secret.
     * For an optional secret, pass a non-empty marker once the user has decided about it (typed a new
     * value or cleared it), and leave out a secret that is not stored.
     */
    secrets: Record<string, string | undefined>;
    /**
     * Tells that the target changed at some time, also when the user changed it back later. Give it,
     * together with `onTargetChange`, when the form unmounts during the edit (for example, on a tab
     * change), so that the dialog keeps the value. When left out, the hook keeps the value.
     */
    hasTargetChanged?: boolean;
    /**
     * Called when a committed target is different from the initial one for the first time.
     */
    onTargetChange?: () => void;
}

/**
 * Output of {@link useCredentialReentry}.
 *
 * @internal
 */
export interface ICredentialReentry {
    /**
     * Compares the target with the initial one. Call it when a field that changes the target loses
     * focus, or when the user selects a value in a dropdown. The comparison uses the values of the next
     * render, so it is safe to call it together with a state update.
     */
    commit: () => void;
    /**
     * The target changed. It stays true when the user changes the target back, because the user can
     * see the stored secrets only on the initial target and must not use them on a different one.
     */
    isTargetChanged: boolean;
    /**
     * The committed target changed and at least one secret is missing. Test and save must be blocked.
     */
    isRequired: boolean;
    /**
     * The committed target changed and this secret is missing. Use it to mark the secret field.
     * Returns false for a name that is not in `secrets`.
     */
    isSecretMissing: (name: string) => boolean;
    /**
     * Commits the current target and returns true if all secrets are present or the target never
     * changed. Use it in `validateForm`: a submit by the Enter key does not blur the focused field.
     */
    validate: () => boolean;
    /**
     * Requires the secrets as after a target change. Call it when the backend rejects a request because
     * the target changed without the secrets, for example, in a part of the URL that the form does not
     * show. It does nothing when `editMode` is false.
     */
    requireAgain: () => void;
}

const hasMissingSecret = (secrets: Record<string, string | undefined>) =>
    Object.values(secrets).some((secret) => !secret);

/**
 * Asks the user to type the secrets again after a change of the data source target.
 *
 * @remarks
 * In edit mode, the backend uses the stored secrets when the request does not contain them. Without
 * this check, a user could change the host and send the stored password to any server.
 *
 * After a target change, the secrets stay required until the end of the edit, also when the user changes
 * the target back.
 *
 * @internal
 */
export function useCredentialReentry({
    editMode,
    target,
    initialTarget,
    secrets,
    hasTargetChanged: hasTargetChangedProp,
    onTargetChange,
}: ICredentialReentryOptions): ICredentialReentry {
    const [isCommitRequested, setIsCommitRequested] = useState(false);
    const [committedTarget, setCommittedTarget] = useState<string | undefined>(undefined);
    const [hasTargetChangedState, setHasTargetChangedState] = useState(false);
    const hasTargetChanged = hasTargetChangedProp ?? hasTargetChangedState;

    // Adjusting state during render: the commit reads the target of the render that follows the
    // request, so a callback with stale form values can call it.
    if (isCommitRequested) {
        setIsCommitRequested(false);
        setCommittedTarget(target);
    }

    const commit = useCallback(() => setIsCommitRequested(true), []);

    const requireAgain = useCallback(() => {
        // Outside edit mode there are no stored secrets, and a parent must not keep a change.
        if (!editMode) {
            return;
        }
        setHasTargetChangedState(true);
        onTargetChange?.();
    }, [editMode, onTargetChange]);

    const isChanged = (value: string | undefined) =>
        editMode && initialTarget !== undefined && value !== undefined && value !== initialTarget;

    const isCommittedTargetChanged = isChanged(committedTarget);
    const isTargetChanged = isCommittedTargetChanged || (editMode && hasTargetChanged);
    const isRequired = isTargetChanged && hasMissingSecret(secrets);

    // Keep the change: a target that changes back does not remove the requirement. An effect, because
    // the onTargetChange callback can update the state of a parent component.
    useEffect(() => {
        if (isCommittedTargetChanged) {
            setHasTargetChangedState(true);
            onTargetChange?.();
        }
    }, [isCommittedTargetChanged, onTargetChange]);

    return {
        commit,
        isTargetChanged,
        isRequired,
        // A name that is not in `secrets` belongs to an authentication method that is not selected.
        isSecretMissing: (name) => isTargetChanged && name in secrets && !secrets[name],
        validate: () => {
            setCommittedTarget(target);
            const isChangedNow = isChanged(target) || (editMode && hasTargetChanged);
            return !(isChangedNow && hasMissingSecret(secrets));
        },
        requireAgain,
    };
}
