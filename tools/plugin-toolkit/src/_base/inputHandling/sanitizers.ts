// (C) 2021-2026 GoodData Corporation

import url from "node:url";

export function sanitizeHostname(hostname: string): string {
    const { protocol } = url.parse(hostname);

    return protocol ? hostname : `https://${hostname}`;
}
