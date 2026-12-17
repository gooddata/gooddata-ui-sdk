// (C) 2007-2026 GoodData Corporation

import { type IHeaderMenuItem } from "./typings.js";

/**
 * @internal
 */
export function activateHeaderMenuItems(items: IHeaderMenuItem[][], ids: Array<string>): IHeaderMenuItem[][] {
    return items.map((headerMenuList) =>
        headerMenuList.map((item: IHeaderMenuItem) => ({ ...item, isActive: ids.includes(item.key) })),
    );
}
