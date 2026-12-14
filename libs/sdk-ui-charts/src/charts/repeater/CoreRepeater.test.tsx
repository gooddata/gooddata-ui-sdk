// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { recordedBackend } from "@gooddata/sdk-backend-mockingbird";
import { prepareExecution } from "@gooddata/sdk-backend-spi";
import { emptyDef } from "@gooddata/sdk-model";

import { CoreRepeater } from "./CoreRepeater.js";

describe("CoreRepeater", () => {
    it("should show the message of the error the execution fails with", async () => {
        // without recordings the execution fails with NoDataError
        render(<CoreRepeater execution={prepareExecution(recordedBackend({}), emptyDef("testWorkspace"))} />);

        expect(await screen.findByText("No data")).toBeInTheDocument();
    });
});
