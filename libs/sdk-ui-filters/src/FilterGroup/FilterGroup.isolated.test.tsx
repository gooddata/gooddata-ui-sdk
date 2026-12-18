// (C) 2007-2026 GoodData Corporation

import { type ReactElement, type ReactNode, useRef, useState } from "react";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "@gooddata/sdk-ui";

import { type IAttributeFilterProps } from "../AttributeFilter/AttributeFilter.js";
import { type IMeasureValueFilterProps } from "../MeasureValueFilter/MeasureValueFilter.js";

import { FilterGroup, type IFilterGroupDropdownListItemProps } from "./FilterGroup.js";

type IMockedAttributeFilterButtonProps = IAttributeFilterProps & {
    onToggleSelection?: () => void;
};

type IMockedDropdownListProps<T> = {
    items: T[];
    renderItem: (props: IFilterGroupDropdownListItemProps<T>) => ReactNode;
    onKeyDownSelect?: (item: T) => void;
    closeDropdown?: () => void;
    accessibilityConfig?: {
        role?: string;
        ariaLabel?: string;
    };
};

const mockAttributeFilterButton = vi.fn();
const mockKeyboardSelect = vi.fn();

function MockAttributeFilterButton(props: IMockedAttributeFilterButtonProps) {
    const ElementsSearchBarComponent = props.ElementsSearchBarComponent!;
    const DropdownButtonComponent = props.DropdownButtonComponent!;
    const buttonRef = useRef<HTMLElement | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const dropdownId = `mock-attribute-filter-${props.title}`;

    mockAttributeFilterButton(props);

    return (
        <div>
            <DropdownButtonComponent
                title={props.title}
                isOpen={isOpen}
                onClick={() => {
                    setIsOpen((prev) => !prev);
                }}
                buttonRef={buttonRef}
                dropdownId={dropdownId}
            />
            {isOpen ? (
                <div role="dialog" aria-label={`${props.title} dialog`} id={dropdownId}>
                    <ElementsSearchBarComponent onSearch={() => {}} searchString="" />
                    <input
                        aria-label={`${props.title} text input`}
                        data-testid={`${props.title}-text-input`}
                    />
                    <button type="button" onClick={props.onToggleSelection}>
                        Toggle selection for {props.title}
                    </button>
                </div>
            ) : null}
        </div>
    );
}

vi.mock("@gooddata/sdk-ui-kit", async () => {
    const actual = await vi.importActual("@gooddata/sdk-ui-kit");

    return {
        ...actual,
        DropdownList: ({
            items,
            renderItem,
            onKeyDownSelect,
            closeDropdown,
            accessibilityConfig,
        }: IMockedDropdownListProps<unknown>) => (
            <div
                role={accessibilityConfig?.role}
                aria-label={accessibilityConfig?.ariaLabel}
                data-testid="mock-dropdown-list"
                onKeyDown={(event) => {
                    if (event.code === "Space") {
                        mockKeyboardSelect();
                        onKeyDownSelect?.(items[0]);
                    }
                }}
            >
                <button
                    type="button"
                    data-testid="keyboard-close"
                    onKeyDown={(event) => {
                        if (event.code === "Escape") {
                            event.preventDefault();
                            event.stopPropagation();
                            closeDropdown?.();
                        }
                    }}
                >
                    Keyboard close
                </button>
                {items.map((item: unknown, index: number) => (
                    <li key={index}>
                        <button
                            type="button"
                            data-testid={`keyboard-select-${index}`}
                            onClick={() => {
                                onKeyDownSelect?.(item);
                            }}
                        >
                            Keyboard select {index}
                        </button>
                        {renderItem({ item, rowIndex: index })}
                    </li>
                ))}
            </div>
        ),
        useMediaQuery: () => false,
    };
});

vi.mock("../AttributeFilter/AttributeFilterButton.js", () => ({
    AttributeFilterButton: (props: IMockedAttributeFilterButtonProps) => (
        <MockAttributeFilterButton {...props} />
    ),
}));

describe("FilterGroup", () => {
    const originalOffsetHeightDescriptor = Object.getOwnPropertyDescriptor(
        HTMLElement.prototype,
        "offsetHeight",
    );

    const waitForAutofocusFrame = async () => {
        await act(async () => {
            await new Promise<void>((resolve) => {
                requestAnimationFrame(() => resolve());
            });
        });
    };

    const mockVisibleInputLayout = () => {
        // jsdom reports zero layout size, so the real autofocus helper would treat the
        // remounted search input as invisible and never run the browser focus path.
        Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
            configurable: true,
            get() {
                return 1;
            },
        });
    };

    afterEach(() => {
        if (originalOffsetHeightDescriptor) {
            Object.defineProperty(HTMLElement.prototype, "offsetHeight", originalOffsetHeightDescriptor);
        } else {
            Reflect.deleteProperty(HTMLElement.prototype, "offsetHeight");
        }
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it("should open the keyboard-selected filter item", async () => {
        const filters = [
            { id: "region", title: "Region" },
            { id: "product", title: "Product" },
        ];

        render(
            <IntlWrapper locale="en-US">
                <FilterGroup<{ id: string; title: string }>
                    title="Filter group"
                    filters={filters}
                    getFilterIdentifier={(filter) => filter.id}
                    isFilterActive={() => false}
                    renderFilter={(filter, AttributeFilterComponent) => {
                        if (!AttributeFilterComponent) {
                            throw new Error("AttributeFilterComponent is required.");
                        }

                        return (
                            <AttributeFilterComponent
                                {...({ title: filter.title } as IAttributeFilterProps)}
                            />
                        );
                    }}
                />
            </IntlWrapper>,
        );

        fireEvent.click(screen.getByRole("button", { name: /filter group/i }));
        fireEvent.click(screen.getByTestId("keyboard-select-1"));

        expect(await screen.findByRole("dialog", { name: "Product dialog" })).toBeInTheDocument();
    });

    it("should close the group when Escape is pressed inside the keyboard-navigated list", async () => {
        const filters = [{ id: "region", title: "Region" }];

        render(
            <IntlWrapper locale="en-US">
                <FilterGroup<{ id: string; title: string }>
                    title="Filter group"
                    filters={filters}
                    getFilterIdentifier={(filter) => filter.id}
                    isFilterActive={() => false}
                    renderFilter={(filter, AttributeFilterComponent) => {
                        if (!AttributeFilterComponent) {
                            throw new Error("AttributeFilterComponent is required.");
                        }

                        return (
                            <AttributeFilterComponent
                                {...({ title: filter.title } as IAttributeFilterProps)}
                            />
                        );
                    }}
                />
            </IntlWrapper>,
        );

        const filterGroupButton = screen.getByRole("button", { name: /filter group/i });
        fireEvent.click(filterGroupButton);

        const keyboardCloseButton = await screen.findByTestId("keyboard-close");
        fireEvent.keyDown(keyboardCloseButton, { code: "Escape" });

        await waitFor(() => {
            expect(screen.queryByTestId("keyboard-close")).not.toBeInTheDocument();
        });
        expect(filterGroupButton).toHaveAttribute("aria-expanded", "false");
    });

    it("should not activate a group item when space is typed into an editable filter input", async () => {
        const filters = [{ id: "region", title: "Region" }];
        render(
            <IntlWrapper locale="en-US">
                <FilterGroup<{ id: string; title: string }>
                    title="Filter group"
                    filters={filters}
                    getFilterIdentifier={(filter) => filter.id}
                    isFilterActive={() => false}
                    renderFilter={(filter, AttributeFilterComponent) => {
                        if (!AttributeFilterComponent) {
                            throw new Error("AttributeFilterComponent is required.");
                        }
                        return (
                            <AttributeFilterComponent
                                {...({ title: filter.title } as IAttributeFilterProps)}
                            />
                        );
                    }}
                />
            </IntlWrapper>,
        );
        fireEvent.click(screen.getByRole("button", { name: /filter group/i }));
        fireEvent.click(screen.getByTestId("s-filter-group-item-region"));

        const textInput = await screen.findByTestId("Region-text-input");
        fireEvent.keyDown(textInput, { key: " ", code: "Space" });

        expect(mockKeyboardSelect).not.toHaveBeenCalled();
    });

    it("should keep focus on the toggled item when the group rerenders", async () => {
        const filters = [{ id: "region", title: "Region" }];

        function Component(): ReactElement {
            const [isFilterActive, setIsFilterActive] = useState(false);

            return (
                <IntlWrapper locale="en-US">
                    <FilterGroup<{ id: string; title: string }>
                        title="Filter group"
                        filters={filters}
                        getFilterIdentifier={(filter) => filter.id}
                        isFilterActive={() => isFilterActive}
                        renderFilter={(filter, AttributeFilterComponent) => {
                            if (!AttributeFilterComponent) {
                                throw new Error("AttributeFilterComponent is required.");
                            }

                            return (
                                <AttributeFilterComponent
                                    {...({
                                        title: filter.title,
                                        onToggleSelection: () => {
                                            setIsFilterActive((prev) => !prev);
                                        },
                                    } as IMockedAttributeFilterButtonProps)}
                                />
                            );
                        }}
                    />
                </IntlWrapper>
            );
        }

        render(<Component />);

        fireEvent.click(screen.getByRole("button", { name: /Filter group/i }));
        fireEvent.click(screen.getByTestId("s-filter-group-item-region"));
        mockVisibleInputLayout();

        const searchInputBeforeToggle = await screen.findByRole("searchbox", {
            name: "Search attribute values",
        });
        // The search input autofocuses itself in a requestAnimationFrame loop once it becomes
        // visible. Awaiting its presence in the DOM does not await that frame, so let the
        // autofocus land here - a frame still queued from the mount would otherwise fire after
        // the toggle below and steal the focus back from the toggled item.
        await waitFor(() => {
            expect(searchInputBeforeToggle).toHaveFocus();
        });
        const toggleSelectionButton = screen.getByRole("button", { name: "Toggle selection for Region" });
        toggleSelectionButton.focus();

        expect(toggleSelectionButton).toHaveFocus();

        fireEvent.click(toggleSelectionButton);

        await waitFor(() => {
            expect(screen.getByTestId("attribute-filter-button-subtitle")).toHaveTextContent("(1/1)");
        });
        await waitForAutofocusFrame();

        const searchInputAfterToggle = screen.getByRole("searchbox", {
            name: "Search attribute values",
        });
        expect(screen.getByRole("button", { name: "Toggle selection for Region" })).toHaveFocus();
        expect(searchInputBeforeToggle).not.toHaveFocus();
        expect(searchInputAfterToggle).not.toHaveFocus();

        expect(
            searchInputAfterToggle,
            "Search input remounted. DOM element should be the same as the one before the toggle.",
        ).toBe(searchInputBeforeToggle);
    });

    it("should render grouped filter items inside a dialog with a list", async () => {
        const filters = [
            { id: "region", title: "Region" },
            { id: "product", title: "Product" },
        ];

        render(
            <IntlWrapper locale="en-US">
                <FilterGroup<{ id: string; title: string }>
                    title="Filter group"
                    filters={filters}
                    getFilterIdentifier={(filter) => filter.id}
                    isFilterActive={() => false}
                    renderFilter={(filter, AttributeFilterComponent) => {
                        if (!AttributeFilterComponent) {
                            throw new Error("AttributeFilterComponent is required.");
                        }

                        return (
                            <AttributeFilterComponent
                                {...({ title: filter.title } as IAttributeFilterProps)}
                            />
                        );
                    }}
                />
            </IntlWrapper>,
        );

        fireEvent.click(screen.getByRole("button", { name: /filter group/i }));

        const dialog = await screen.findByRole("dialog", { name: "Filter group: Filter group" });
        const list = await screen.findByRole("list", { name: "Filter group: Filter group" });
        const items = screen.getAllByRole("listitem");

        expect(dialog).toBeInTheDocument();
        expect(dialog).toContainElement(list);
        expect(items).toHaveLength(filters.length);
    });

    it("should give the dialog the id that the button references with aria-controls", async () => {
        const filters = [
            { id: "region", title: "Region" },
            { id: "product", title: "Product" },
        ];

        render(
            <IntlWrapper locale="en-US">
                <FilterGroup<{ id: string; title: string }>
                    title="Filter group"
                    filters={filters}
                    getFilterIdentifier={(filter) => filter.id}
                    isFilterActive={() => false}
                    renderFilter={(filter, AttributeFilterComponent) => {
                        if (!AttributeFilterComponent) {
                            throw new Error("AttributeFilterComponent is required.");
                        }

                        return (
                            <AttributeFilterComponent
                                {...({ title: filter.title } as IAttributeFilterProps)}
                            />
                        );
                    }}
                />
            </IntlWrapper>,
        );

        const button = screen.getByRole("button", { name: /filter group/i });
        expect(button).not.toHaveAttribute("aria-controls");

        fireEvent.click(button);

        const dialog = await screen.findByRole("dialog", { name: "Filter group: Filter group" });
        const controls = button.getAttribute("aria-controls");

        expect(controls).toMatch(/^dropdown-/);
        expect(document.getElementById(controls!)).toBe(dialog);
    });

    it("should expose the aria description of a filter as the description of its item", async () => {
        const filters = [
            { id: "region", title: "Region" },
            { id: "product", title: "Product" },
        ];

        render(
            <IntlWrapper locale="en-US">
                <FilterGroup<{ id: string; title: string }>
                    title="Filter group"
                    filters={filters}
                    getFilterIdentifier={(filter) => filter.id}
                    isFilterActive={() => false}
                    getAriaDescription={(filterIdentifier) =>
                        filterIdentifier === "region" ? "Linked filter" : undefined
                    }
                    renderFilter={(filter, AttributeFilterComponent) => {
                        if (!AttributeFilterComponent) {
                            throw new Error("AttributeFilterComponent is required.");
                        }

                        return (
                            <AttributeFilterComponent
                                {...({ title: filter.title } as IAttributeFilterProps)}
                            />
                        );
                    }}
                />
            </IntlWrapper>,
        );

        fireEvent.click(screen.getByRole("button", { name: /filter group/i }));

        const regionItem = await screen.findByRole("button", { name: /^Region/ });
        const productItem = screen.getByRole("button", { name: /^Product/ });

        expect(regionItem).toHaveAccessibleDescription("Linked filter");
        expect(regionItem).not.toHaveAccessibleName(/Linked filter/);
        expect(productItem).not.toHaveAttribute("aria-describedby");
    });

    it("should keep the filters mounted when the group gets new inline callbacks", async () => {
        const filters = [{ id: "region", title: "Region" }];
        const renderGroup = () => (
            <IntlWrapper locale="en-US">
                <FilterGroup<{ id: string; title: string }>
                    title="Filter group"
                    filters={filters}
                    getFilterIdentifier={(filter) => filter.id}
                    isFilterActive={() => false}
                    getTitleExtension={() => null}
                    getAriaDescription={() => "Linked filter"}
                    renderFilter={(filter, AttributeFilterComponent) => {
                        if (!AttributeFilterComponent) {
                            throw new Error("AttributeFilterComponent is required.");
                        }

                        return (
                            <AttributeFilterComponent
                                {...({ title: filter.title } as IAttributeFilterProps)}
                            />
                        );
                    }}
                />
            </IntlWrapper>
        );

        const { rerender } = render(renderGroup());

        fireEvent.click(screen.getByRole("button", { name: /filter group/i }));
        fireEvent.click(await screen.findByRole("button", { name: /^Region/ }));
        expect(await screen.findByRole("dialog", { name: "Region dialog" })).toBeInTheDocument();

        rerender(renderGroup());

        expect(screen.getByRole("dialog", { name: "Region dialog" })).toBeInTheDocument();
    });
    it("should update the description and title extension of a measure value filter with unchanged props", async () => {
        const filters = [{ id: "revenue", title: "Revenue" }];
        const measureValueFilterProps: IMeasureValueFilterProps = {
            measureIdentifier: "revenue",
            buttonTitle: "Revenue",
            onApply: () => {},
        };
        const renderGroup = (note: string) => (
            <IntlWrapper locale="en-US">
                <FilterGroup<{ id: string; title: string }>
                    title="Filter group"
                    filters={filters}
                    getFilterIdentifier={(filter) => filter.id}
                    isFilterActive={() => false}
                    getTitleExtension={() => <span data-testid="title-extension">{note}</span>}
                    getAriaDescription={() => note}
                    renderFilter={(_filter, _AttributeFilterComponent, MeasureValueFilterComponent) => {
                        if (!MeasureValueFilterComponent) {
                            throw new Error("MeasureValueFilterComponent is required.");
                        }

                        return <MeasureValueFilterComponent {...measureValueFilterProps} />;
                    }}
                />
            </IntlWrapper>
        );

        const { rerender } = render(renderGroup("First note"));
        fireEvent.click(screen.getByRole("button", { name: /filter group/i }));
        expect(await screen.findByRole("button", { name: /^Revenue/ })).toHaveAccessibleDescription(
            "First note",
        );

        rerender(renderGroup("Second note"));

        expect(screen.getByRole("button", { name: /^Revenue/ })).toHaveAccessibleDescription("Second note");
        expect(screen.getByTestId("title-extension")).toHaveTextContent("Second note");
    });
});
