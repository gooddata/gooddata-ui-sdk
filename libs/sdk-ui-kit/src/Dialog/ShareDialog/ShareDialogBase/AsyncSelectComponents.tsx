// (C) 2021-2026 GoodData Corporation

import { type ReactElement } from "react";

import {
    type GroupHeadingProps,
    type GroupProps,
    type InputProps,
    type MenuListProps,
    type NoticeProps,
    type OptionProps,
    components as ReactSelectComponents,
} from "react-select";

import { LoadingMask } from "../../../LoadingMask/LoadingMask.js";

import {
    type ISelectErrorOption,
    type ISelectOption,
    isGranteeItem,
    isGranteeUser,
    isSelectErrorOption,
} from "./types.js";
import { getGranteeItemTestId } from "./utils.js";

export function EmptyRenderer(): ReactElement | null {
    return null;
}

export function LoadingMessageRenderer(): ReactElement {
    return (
        <div className="gd-share-dialog-loading-mask-container">
            <LoadingMask size="small" />
        </div>
    );
}

export function NoOptionsMessageRenderer(props: NoticeProps): ReactElement {
    return (
        <div className="s-gd-share-dialog-no-option" aria-label="Share dialog no match">
            <ReactSelectComponents.NoOptionsMessage {...props} />
        </div>
    );
}

export function MenuListRendered(props: MenuListProps<ISelectOption, false>): ReactElement {
    return (
        <ReactSelectComponents.MenuList {...props}>
            <div className="s-gd-share-dialog-menu">{props.children}</div>
        </ReactSelectComponents.MenuList>
    );
}

export function InputRendered(props: InputProps): ReactElement {
    return (
        <div className="gd-share-dialog-input s-gd-share-dialog-input">
            <ReactSelectComponents.Input {...props} />
        </div>
    );
}

function OptionContentRenderer(item: ISelectOption): ReactElement {
    if (isGranteeUser(item.value)) {
        return (
            <>
                {item.label} <span className={"option-email"}>{item.value.email}</span>
            </>
        );
    }

    return <> {item.label} </>;
}

export function ErrorOptionRenderer(errorOption: ISelectErrorOption): ReactElement {
    return (
        <div
            className={`gd-share-dialog-option-error s-gd-share-dialog-option-error`}
            aria-label="Share dialog error"
        >
            <span className="gd-share-dialog-option-error-content">{errorOption.label}</span>
        </div>
    );
}

export function OptionRenderer({
    className,
    cx,
    isFocused,
    innerRef,
    innerProps,
    data,
}: OptionProps<ISelectOption, false>): ReactElement {
    if (isSelectErrorOption(data)) {
        return ErrorOptionRenderer(data);
    }

    let sTestStyle = "";

    if (isGranteeItem(data.value)) {
        sTestStyle = getGranteeItemTestId(data.value, "option");
    }

    const componentStyle = cx(
        {
            option: true,
            "option--is-focused": isFocused,
        },
        className,
    );

    return (
        <div ref={innerRef} className={`${componentStyle} ${sTestStyle}`} {...innerProps}>
            <div className="option-content">{OptionContentRenderer(data)}</div>
        </div>
    );
}

export function GroupRenderer(props: GroupProps<ISelectOption, false>): ReactElement {
    return (
        <ReactSelectComponents.Group
            {...props}
            innerProps={
                { ...props.innerProps, role: "group", "aria-labelledby": props.headingProps.id } as any
            }
        />
    );
}

export function GroupHeadingRenderer(props: GroupHeadingProps): ReactElement {
    const { id, data } = props;
    return (
        <div className={"gd-share-dialog-select-group-heading"} id={id}>
            <h3 role="presentation" className="gd-typography gd-typography--h3">
                {data.label}
            </h3>
        </div>
    );
}
