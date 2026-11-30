// (C) 2026 GoodData Corporation

/**
 * Returns the replacement of an object, or undefined to keep it and look inside it.
 *
 * @internal
 */
export type ObjectReplacer = (node: object, path: string) => unknown;

function childPath(path: string, key: string | number): string {
    if (typeof key === "number") {
        return `${path}[${key}]`;
    }
    return path === "" ? key : `${path}.${key}`;
}

/**
 * A deep copy of the value with every object the replacer returns a value for replaced. Paths read
 * as the sdk-model validator writes them, for example `content.pages[0].layout`.
 *
 * @internal
 */
export function mapObjectsDeep(value: unknown, replace: ObjectReplacer, path = ""): unknown {
    if (Array.isArray(value)) {
        return value.map((item: unknown, index) => mapObjectsDeep(item, replace, childPath(path, index)));
    }
    if (value === null || typeof value !== "object") {
        return value;
    }
    const replaced = replace(value, path);
    if (replaced !== undefined) {
        return replaced;
    }
    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
            key,
            mapObjectsDeep(item, replace, childPath(path, key)),
        ]),
    );
}
