// (C) 2026 GoodData Corporation

import type { MessageDescriptor } from "react-intl";

import type { IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import type { ISettings, IdentifierRef } from "@gooddata/sdk-model";
import type { YamlCompletionSource } from "@gooddata/sdk-ui-kit";

import type { ICatalogItem, ICatalogItemRef } from "../catalogItem/types.js";
import type { ObjectTypes } from "../objectType/constants.js";
import type { ObjectType } from "../objectType/types.js";
import type { useFeatureFlag } from "../permission/PermissionsContext.js";

/**
 * Where a value sits in the document, as object keys and array indexes.
 * @internal
 */
export type AsCodeDocumentPath = ReadonlyArray<string | number>;

export type AsCodeFeatureFlag = Parameters<typeof useFeatureFlag>[0];

export type AsCodeObjectType =
    | typeof ObjectTypes.METRIC
    | typeof ObjectTypes.PARAMETER
    | typeof ObjectTypes.COMPUTED_ATTRIBUTE
    | typeof ObjectTypes.VISUALIZATION;

export interface IAsCodeMessages {
    createTitle: MessageDescriptor;
    editTitle: MessageDescriptor;
    viewTitle: MessageDescriptor;
    duplicate: MessageDescriptor;
    createDefaultTitle: MessageDescriptor;
    createSuccess: MessageDescriptor;
    updateSuccess: MessageDescriptor;
    sectionHeader: MessageDescriptor;
    sectionHeaderTooltip: MessageDescriptor;
    help: MessageDescriptor;
    submitError: MessageDescriptor;

    deleteTitle: MessageDescriptor;
    deleteBody: MessageDescriptor;
    deleteSubmit: MessageDescriptor;
    deleteSuccess: MessageDescriptor;
    deleteError: MessageDescriptor;
}

/**
 * What a failure marks in the editor: the value at `path`, or with `target: "key"` the key that names
 * it, as for an unknown key; or, in a document that does not parse, the text at `range` (character
 * offsets). A failure with neither (an empty document) has nothing to mark and shows only as a banner.
 * @internal
 */
export type AsCodeFieldMark =
    | { path?: AsCodeDocumentPath; target?: "key"; range?: never }
    | { range: { readonly from: number; readonly to: number }; path?: never; target?: never };

/** @internal */
export type AsCodeValidation<TDef> =
    | { isValid: true; definition: TDef }
    | ({ isValid: false; error: string } & AsCodeFieldMark);

/**
 * Identity rule per flow: `edit` keeps `fixedIdentifier`; `duplicate` accepts and ignores any id (the
 * copy re-derives identity downstream); `create` applies the entity's own id policy.
 * @internal
 */
export type AsCodeValidationContext =
    | { intent: "create" }
    | { intent: "edit"; fixedIdentifier: string }
    | { intent: "duplicate" };

/**
 * The failure of {@link IAsCodeEditing.validate} for a failed per-type validation and its localized
 * message.
 * @internal
 */
export function toAsCodeFailure(failure: AsCodeFieldMark, error: string): AsCodeValidation<never> {
    return failure.range === undefined
        ? { isValid: false, error, path: failure.path, target: failure.target }
        : { isValid: false, error, range: failure.range };
}

/** @internal */
export function fixedIdentifierOf(context: AsCodeValidationContext): string | undefined {
    return context.intent === "edit" ? context.fixedIdentifier : undefined;
}

/** @internal */
export type AsCodeSerialization = {
    yaml: string;
    /**
     * False for a definition with no code form at all, so no edit of it can be saved — as opposed to a
     * document the codec's own rules reject, which the author can act on.
     */
    hasCodeForm: boolean;
};

/** @internal */
export interface IAsCodeEditing<TDef> {
    completionSource: YamlCompletionSource;
    /** A throw is a failure to load the object, not a document error: the dialog closes. */
    serialize(definition: TDef): AsCodeSerialization;
    validate(value: string, context: AsCodeValidationContext): AsCodeValidation<TDef>;
    /** Re-adds content the YAML can't express; applied on every persisting path. Omit if lossless. */
    reconcile?(base: TDef, edited: TDef): TDef;
}

/**
 * `update`'s `definition` (already reconciled) is authoritative for content; `base` supplies only the
 * server-managed identity the definition shape cannot carry.
 */
export interface IAsCodeMutationPort<TDef = unknown, TItem extends ICatalogItem = ICatalogItem> {
    create(definition: TDef): Promise<TItem>;
    update(base: TDef, definition: TDef): Promise<TItem>;
    delete(ref: ICatalogItemRef): Promise<void>;
}

/**
 * The `never` fields keep the variants exclusive: excess-property checking runs per union constituent,
 * so without them a literal mixing both (e.g. `load` with no `loadError`) would typecheck.
 * @internal
 */
export type AsCodeSeed<TDef, TItem extends ICatalogItem> =
    | { editSeed(item: TItem): TDef; load?: never; loadError?: never }
    | {
          editSeed?: never;
          load(backend: IAnalyticalBackend, workspace: string, item: TItem): Promise<TDef>;
          loadError: MessageDescriptor;
      };

/** @internal */
export function isLoadSeed<TDef, TItem extends ICatalogItem>(
    seed: AsCodeSeed<TDef, TItem>,
): seed is Extract<AsCodeSeed<TDef, TItem>, { loadError: MessageDescriptor }> {
    return seed.load !== undefined;
}

/** @internal */
export function loadErrorOf(descriptor: IAsCodeDescriptor): MessageDescriptor | undefined {
    return isLoadSeed(descriptor.seed) ? descriptor.seed.loadError : undefined;
}

/** @internal */
export interface IAsCodeReference extends IdentifierRef {
    title: string;
}

/** @internal */
export type AsCodeUsageCheck<TItem extends ICatalogItem> = (
    | { mode: "warn" }
    /**
     * Refuses the deletion while any reference exists or the lookup fails, replaces the delete body with
     * `blockedMessage`, and lists the referencing titles behind a Show more/Show less toggle.
     */
    | { mode: "block"; blockedMessage: MessageDescriptor }
) & {
    load(backend: IAnalyticalBackend, workspace: string, item: TItem): Promise<IAsCodeReference[]>;
    /** Gets `{count}`, the number of objects that `load` returns. */
    warningMessage: MessageDescriptor;
};

/**
 * Duplicate-collision retry: the create dialog retries without the id when a copy's derived id
 * collides. Omitted by a type whose creates never carry an id.
 * @internal
 */
export type AsCodeIdentity<TDef> = {
    read(definition: TDef): string | undefined;
    strip(definition: TDef): TDef;
};

/**
 * A component calling `useEditing` (or the other hooks here) must bind to ONE descriptor per mount and
 * remount when the type changes (the detail dispatch keys on `objectType`), or the hook order shifts
 * and breaks the rules of hooks.
 */
export interface IAsCodeDescriptor<TDef = unknown, TItem extends ICatalogItem = ICatalogItem> {
    objectType: ObjectType;
    docsUrl: string;
    featureFlag?: AsCodeFeatureFlag;
    messages: IAsCodeMessages;

    /** `null` while an async editing brain is still loading. */
    useEditing(): IAsCodeEditing<TDef> | null;
    /**
     * Starts/retries building the async editing brain; the promise rejects when it can't be built. The
     * returned function must keep a stable identity while the request target is unchanged — it is an
     * effect dependency, so a new identity re-issues the request.
     */
    useRequestEditing?(): () => Promise<void>;
    useIsItemEditable?(item: TItem): boolean;
    /** Extra requirement for creation, ANDed with the feature flag and manage permission. */
    useCreateGate?(): boolean;
    createMutationPort(
        backend: IAnalyticalBackend,
        workspace: string,
        settings: ISettings | undefined,
    ): IAsCodeMutationPort<TDef, TItem>;

    emptyDefinition(defaultTitle: string): TDef;
    seed: AsCodeSeed<TDef, TItem>;
    usageCheck?: AsCodeUsageCheck<TItem>;
    identity?: AsCodeIdentity<TDef>;
    toCopy(source: TDef): TDef;
    /** Presence signals the type has a standalone editor; its label opens it. */
    openAction?: MessageDescriptor;
}

/** Infers a descriptor's generics at authoring while the registry stores it widened. */
export function defineAsCodeDescriptor<TDef, TItem extends ICatalogItem>(
    descriptor: IAsCodeDescriptor<TDef, TItem>,
): IAsCodeDescriptor<TDef, TItem> {
    return descriptor;
}
