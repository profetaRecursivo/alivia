import React from "react";
import Svg, { Line, Rect, type SvgProps } from "react-native-svg";

type TabIconProps = {
  size?: number;
  color: SvgProps["color"];
};

export function VencimientosIcon({ size = 24, color }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect
        x={3}
        y={5}
        width={18}
        height={16}
        rx={3}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
      />
      <Line
        x1={7}
        y1={2}
        x2={7}
        y2={7}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Line
        x1={17}
        y1={2}
        x2={17}
        y2={7}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Line x1={3} y1={10} x2={21} y2={10} stroke={color} strokeWidth={1.8} />
      <Line
        x1={9}
        y1={13}
        x2={15}
        y2={18}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Line
        x1={15}
        y1={13}
        x2={9}
        y2={18}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function StockIcon({ size = 24, color }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={7} y={2} width={10} height={9} rx={2} fill={color} />
      <Rect x={2} y={12} width={10} height={9} rx={2} fill={color} />
      <Rect x={12.5} y={12} width={9.5} height={9} rx={2} fill={color} />
    </Svg>
  );
}
