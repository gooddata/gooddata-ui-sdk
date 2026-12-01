// (C) 2026 GoodData Corporation

/** @internal */
export function isModelRef(node: object): node is { identifier: string; type?: unknown } {
    return typeof (node as { identifier?: unknown }).identifier === "string";
}

/** @internal */
export function isStoredRefV3(node: object): node is { identifier: { id: string; type?: unknown } } {
    const { identifier } = node as { identifier?: { id?: unknown } };
    return typeof identifier === "object" && identifier !== null && typeof identifier.id === "string";
}
