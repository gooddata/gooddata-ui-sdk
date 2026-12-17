// (C) 2026 GoodData Corporation

import { describeDisabledButtonContract } from "../../../test/disabledButtonContract.test.utils.js";

import { ExpandPill } from "./ExpandPill.js";

describeDisabledButtonContract("ExpandPill while loading", {
    enabledAriaDisabled: "never",
    disabledClassName: "gd-ui-kit-stacked-disclosure__toggle--isDisabled",
    renderButton: ({ isDisabled, onClick }) => (
        <ExpandPill
            isExpanded={false}
            label="3 more"
            controlsId="items"
            isLoading={isDisabled === true}
            onToggle={onClick}
        />
    ),
    canSubmit: false,
});
