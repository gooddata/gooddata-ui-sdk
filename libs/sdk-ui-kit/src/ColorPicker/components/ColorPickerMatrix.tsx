// (C) 2007-2026 GoodData Corporation

import { type ReactNode, memo, useCallback, useMemo } from "react";

import cx from "classnames";
import { type ColorFormats } from "tinycolor2";

import { SATURATION_ARRAY, getColorStyle, getHexFromHslColor } from "../utils.js";

export interface IColorPickerMatrixProps {
    initColor: ColorFormats.HSL;
    onColorSelected: (color: ColorFormats.HSL) => void;
}

export const ColorPickerMatrix = memo(function ColorPickerMatrix(props: IColorPickerMatrixProps): ReactNode {
    return (
        <div className="color-picker-component">
            <ColorPickerRow
                lightness={0.7}
                initColor={props.initColor}
                onColorSelected={props.onColorSelected}
            />
            <ColorPickerRow
                lightness={0.5}
                initColor={props.initColor}
                onColorSelected={props.onColorSelected}
            />
            <ColorPickerRow
                lightness={0.3}
                initColor={props.initColor}
                onColorSelected={props.onColorSelected}
            />
        </div>
    );
});

interface IColorPickerRowProps extends IColorPickerMatrixProps {
    lightness: number;
}

const ColorPickerRow = memo(function ColorPickerRow({
    onColorSelected,
    initColor,
    lightness,
}: IColorPickerRowProps): ReactNode {
    const getCellClassNames = useCallback((hslColor: ColorFormats.HSL) => {
        return cx("color-picker-cell", `s-color-${Math.floor(hslColor.h + (hslColor.s + hslColor.l) * 100)}`);
    }, []);

    const handleColorClick = useCallback(
        (color: ColorFormats.HSL) => () => {
            onColorSelected(color);
        },
        [onColorSelected],
    );

    const colorCells = useMemo(() => {
        return SATURATION_ARRAY.map((saturation) => {
            const newColor = {
                h: initColor.h,
                s: saturation,
                l: lightness,
            };

            const selectColor = handleColorClick(newColor);

            return (
                <div
                    role="button"
                    aria-label={getHexFromHslColor(newColor)}
                    tabIndex={-1}
                    key={lightness + saturation}
                    className={getCellClassNames(newColor)}
                    style={getColorStyle(newColor)}
                    onClick={selectColor}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            selectColor();
                        }
                    }}
                />
            );
        });
    }, [initColor.h, lightness, getCellClassNames, handleColorClick]);

    return <div className="color-picker-row">{colorCells}</div>;
});
