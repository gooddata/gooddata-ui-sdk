// (C) 2026 GoodData Corporation

import { type IIconProps } from "../typings.js";
import { combineIconClasses } from "../utils.js";

/**
 * @internal
 */
export function S3({ color = "#687581", className, width = 16, height = 16, ariaHidden }: IIconProps) {
    return (
        <svg
            className={combineIconClasses(className)}
            width={width}
            height={height}
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden={ariaHidden}
            xmlns="http://www.w3.org/2000/svg"
        >
            <g stroke={color} strokeWidth={0.75}>
                <ellipse cx="8" cy="3.5" rx="6" ry="2" />
                <path
                    d="M2 3.5 L3.6 13.2 C3.8 14.3 5.8 15 8 15 C10.2 15 12.2 14.3 12.4 13.2 L14 3.5"
                    strokeLinejoin="round"
                />
                <path d="M2.7 7.6 C4 8.6 12 8.6 13.3 7.6" />
            </g>
        </svg>
    );
}
