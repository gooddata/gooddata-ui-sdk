// (C) 2007-2026 GoodData Corporation

import { type CSSProperties } from "react";

import { _merge } from "@gooddata/util";

import { Overlay } from "./Overlay.js";
import { type IOverlayProps, type IOverlayState } from "./typings.js";

/**
 * @internal
 */

export class FullScreenOverlay extends Overlay<IOverlayState> {
    constructor(props: IOverlayProps<any>) {
        super(props);

        this.state = _merge(this.state, {
            position: {},
            overflow: "auto",
            scrollTop: 0,
        });
    }

    override UNSAFE_componentWillMount(): void {
        super.UNSAFE_componentWillMount();

        const { body } = document;

        const { overflow } = getComputedStyle(body);
        const { scrollTop } = body;

        this.setState({
            overflow,
            scrollTop,
        });

        body.style.overflow = "hidden";
        body.scrollTop = 0;
    }

    override componentWillUnmount(): void {
        super.componentWillUnmount();

        const { body } = document;
        body.style.overflow = this.state.overflow ?? "";
        body.scrollTop = this.state.scrollTop ?? 0;
    }

    public override getOverlayStyles = (): CSSProperties => {
        const zIndex = this.getZIndex();
        const additionalStyles = zIndex ? { zIndex } : {};

        return {
            position: "fixed",
            left: 0,
            top: 0,
            bottom: 0,
            right: 0,
            ...additionalStyles,
        };
    };
}
