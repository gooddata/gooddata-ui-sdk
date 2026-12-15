// (C) 2026 GoodData Corporation

import { type IntlShape, defineMessages } from "react-intl";

import { type AsCodeFieldMark, type AsCodeValidation, toAsCodeFailure } from "./descriptor.js";
import type { YamlSyntaxError } from "./validateYaml.js";

const messages = defineMessages({
    syntaxErrorAt: { id: "analyticsCatalog.asCode.validation.syntaxErrorAt" },
});

/**
 * The failure of a YAML document. One the parser rejects at a known place names where, and why in the
 * parser's own (English) words; any other gets the entity's own message.
 */
export function toYamlAsCodeFailure(
    intl: IntlShape,
    failure: AsCodeFieldMark & { syntaxError?: YamlSyntaxError },
    entityMessage: () => string,
): AsCodeValidation<never> {
    return toAsCodeFailure(
        failure,
        failure.syntaxError
            ? intl.formatMessage(messages.syntaxErrorAt, failure.syntaxError)
            : entityMessage(),
    );
}
