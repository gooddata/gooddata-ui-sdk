// (C) 2007-2026 GoodData Corporation

import { type MouseEvent, type ReactNode } from "react";

import cx from "classnames";

/**
 * @internal
 */
export type TypographyTagName = "h1" | "h2" | "h3" | "p";

/**
 * @internal
 */
export interface ITypographyProps {
    tagName: TypographyTagName;
    /**
     * Which tag's look to use. Defaults to `tagName`; set it to keep a look while changing the heading level.
     */
    variant?: TypographyTagName;
    children: ReactNode;
    className?: string;
    onClick?: (e: MouseEvent) => void;
    title?: string;
    id?: string;
}

/**
 * @internal
 */
export function Typography({
    tagName: Tag,
    variant = Tag,
    children,
    className,
    title,
    id,
    onClick,
}: ITypographyProps) {
    return (
        <Tag
            className={cx("gd-typography", `gd-typography--${variant}`, className)}
            onClick={onClick}
            title={title}
            id={id}
        >
            {children}
        </Tag>
    );
}
