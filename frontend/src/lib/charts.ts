import type { EChartsCoreOption } from "echarts/core";

/** The brand's shades, as in theme.css, which a chart can't read by class name. */
export const CHART_COLOR = {
  ink: "#073b4c",
  muted: "#4c7180",
  line: "#e3eaec",
  panel: "#ffffff",
  sea: "#06d6a0",
  marigold: "#ffc145",
  coral: "#f78c6b",
  cerulean: "#118ab2",
  // The darker shade, because white numbers are drawn on it.
  raspberry: "#c9254d",
  mist: "#cdd8db",
};

export interface Series {
  name: string;
  color: string;
  /** Numbers drawn on this color. */
  onColor?: string;
  values: number[];
}

const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';

export const tooltip = {
  trigger: "axis",
  axisPointer: { type: "shadow", shadowStyle: { color: "rgb(7 59 76 / 0.05)" } },
  confine: true,
  valueFormatter: (value: unknown) => String(Number(value) || 0),
  borderWidth: 0,
  padding: [8, 12],
  textStyle: { color: CHART_COLOR.ink, fontSize: 13 },
} as const;

/**
 * Stacked bars. Only the last part of each bar has round corners, on the end away from the
 * axis, and a gap in the panel's color separates the parts.
 */
export function stackedSeries(series: Series[], direction: "across" | "up"): EChartsCoreOption[] {
  const isLast = (index: number, bar: number) => series.slice(index + 1).every((later) => !later.values[bar]);
  const rounded = direction === "across" ? [0, 4, 4, 0] : [4, 4, 0, 0];
  return series.map(({ name, color, onColor = CHART_COLOR.ink, values }, index) => ({
    type: "bar",
    name,
    stack: "all",
    barWidth: direction === "across" ? 24 : "60%",
    barMaxWidth: 24,
    itemStyle: { color, borderColor: CHART_COLOR.panel, borderWidth: 1 },
    label: {
      show: true,
      color: onColor,
      fontFamily: MONO,
      fontWeight: 600,
      fontSize: 12,
    },
    // A bar of zero would still draw its gap, over the axis line.
    data: values.map((value, bar) => ({ value: value || "-", itemStyle: { borderRadius: isLast(index, bar) ? rounded : 0 } })),
  }));
}
