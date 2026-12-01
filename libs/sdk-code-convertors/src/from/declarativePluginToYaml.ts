// (C) 2023-2026 GoodData Corporation

import { Document, Pair } from "yaml";

import { type DeclarativeDashboardPlugin } from "@gooddata/api-client-tiger";
import type { Plugin } from "@gooddata/sdk-code-schemas/v1";
import { type IDashboardPluginDefinition } from "@gooddata/sdk-model";

import { PLUGIN_COMMENT } from "../utils/texts.js";
import { fillOptionalMetaFields, pythonReadableYaml } from "../utils/yamlUtils.js";

export type PluginDefinition = IDashboardPluginDefinition;

/** @public */
export function declarativePluginToYaml(plugin: DeclarativeDashboardPlugin): {
    content: string;
    json: Plugin;
} {
    const content = plugin.content as PluginDefinition;

    // Create new doc and add mandatory fields right away
    const doc = new Document(
        {
            type: "plugin",
            id: plugin.id,
        },
        pythonReadableYaml,
    );

    // Add intro comment to the document
    doc.commentBefore = PLUGIN_COMMENT;

    // Add optional meta fields
    fillOptionalMetaFields(doc, plugin);

    // Url
    doc.add(new Pair("url", content.url));

    return {
        content: doc.toString({
            lineWidth: 0,
        }),
        json: doc.toJSON() as Plugin,
    };
}
