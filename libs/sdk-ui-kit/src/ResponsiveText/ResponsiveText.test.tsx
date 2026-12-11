// (C) 2007-2026 GoodData Corporation

import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { type IResponsiveTextProps, ResponsiveText } from "./ResponsiveText.js";

describe("ResponsiveText", () => {
    function createWindowMock() {
        return {
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            getComputedStyle: vi.fn(
                (): any =>
                    ({
                        fontSize: "20px",
                    }) as any,
            ),
        };
    }

    it("should set component configurable properties", () => {
        const props: IResponsiveTextProps = {
            tagName: "span",
            tagClassName: "test-class",
            title: "Responsive text title",
        };
        render(<ResponsiveText {...props} />);

        expect(screen.getByTitle(props.title!)).toHaveClass("test-class");
        expect(screen.getByTitle(props.title!)).toBeInTheDocument();
    });

    it("should add resize window event listener when component is mounted", async () => {
        const props = {
            window: createWindowMock(),
        };
        render(<ResponsiveText {...props} />);

        await waitFor(() => {
            expect(props.window.addEventListener).toBeCalledWith("resize", expect.any(Function));
        });
    });

    it("should remove window event listener when component is unmounted", async () => {
        const props = {
            window: createWindowMock(),
        };
        const { unmount } = render(<ResponsiveText {...props} />);

        unmount();

        await waitFor(() => {
            expect(props.window.removeEventListener).toBeCalledWith("resize", expect.any(Function));
        });
    });

    describe("fitting the text", () => {
        function renderTextDrawnAt(drawnWidth: number, minFontSize?: number) {
            const spies = [
                vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(200),
                vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40),
                vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(400),
                vi
                    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
                    .mockReturnValue(new DOMRect(0, 0, drawnWidth, (40 * drawnWidth) / 200)),
            ];
            onTestFinished(() => spies.forEach((spy) => spy.mockRestore()));
            render(
                <ResponsiveText window={createWindowMock()} title="Fitted" minFontSize={minFontSize}>
                    Text twice as wide as its box
                </ResponsiveText>,
            );
            return screen.getByTitle("Fitted");
        }

        it("shrinks the font by how much wider the text is than its box", async () => {
            const text = renderTextDrawnAt(200);

            await waitFor(() => expect(text).toHaveStyle({ fontSize: "10px" }));
        });

        it("fits the text to its layout size when a transform scales it", async () => {
            const text = renderTextDrawnAt(100);

            await waitFor(() => expect(text).toHaveStyle({ fontSize: "10px" }));
        });

        it("uses the smallest font size while the text is drawn at zero width", async () => {
            const text = renderTextDrawnAt(0, 12);

            await waitFor(() => expect(text).toHaveStyle({ fontSize: "12px" }));
        });
    });
});
