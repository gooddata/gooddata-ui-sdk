// (C) 2026 GoodData Corporation

import { describeDisabledButtonContract } from "../../../test/disabledButtonContract.test.utils.js";

import { UiPaginationButton } from "./UiPaginationButton.js";

describeDisabledButtonContract("UiPaginationButton", {
    enabledAriaDisabled: "follows-prop",
    disabledClassName: "gd-ui-kit-pagination-button--isDisabled",
    renderButton: ({ isDisabled, onClick }) => (
        <UiPaginationButton direction="next" label="Next page" isDisabled={isDisabled} onClick={onClick} />
    ),
    canSubmit: false,
});
