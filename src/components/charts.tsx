import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { Txt, withAlpha } from '@/src/components/ui';
import { formatMoney, shortMonthLabel } from '@/src/lib/format';
import { useTheme } from '@/src/theme/ThemeProvider';

/**
 * Render-prop wrapper that measures its own width and hands it to a chart —
 * the SVG charts need a concrete pixel width, not a percentage.
 */
export function ChartSizer({ children }: { children: (width: number) => ReactNode }) {
  const [width, setWidth] = useState(0);
  return (
    <View style={{ width: '100%' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? children(width) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Geometry helpers                                                            */
/* -------------------------------------------------------------------------- */

const polar = (cx: number, cy: number, r: number, angle: number) => ({
  x: cx + r * Math.cos(angle - Math.PI / 2),
  y: cy + r * Math.sin(angle - Math.PI / 2),
});

/** Donut segment path between two angles (radians), with an inner radius. */
function arcPath(cx: number, cy: number, outer: number, inner: number, start: number, end: number) {
  const large = end - start > Math.PI ? 1 : 0;
  const p1 = polar(cx, cy, outer, start);
  const p2 = polar(cx, cy, outer, end);
  const p3 = polar(cx, cy, inner, end);
  const p4 = polar(cx, cy, inner, start);

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outer} ${outer} 0 ${large} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${inner} ${inner} 0 ${large} 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

/* -------------------------------------------------------------------------- */
/* Donut — composition of a total by category                                  */
/* -------------------------------------------------------------------------- */

export type DonutSlice = {
  key: string;
  label: string;
  value: number;
  color: string;
};

export function DonutChart({
  data,
  size = 200,
  currency,
  centerLabel,
}: {
  data: DonutSlice[];
  size?: number;
  currency: string;
  centerLabel: string;
}) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<string | null>(null);

  const total = data.reduce((s, d) => s + d.value, 0);
  const cx = size / 2;
  const cy = size / 2;
  const outer = size / 2 - 6;
  const inner = outer * 0.64;
  /** 2px surface gap between adjacent fills, expressed as an angle. */
  const gap = total > 0 && data.length > 1 ? 2 / outer : 0;

  const segments = useMemo(() => {
    let cursor = 0;
    return data.map((d) => {
      const sweep = total > 0 ? (d.value / total) * Math.PI * 2 : 0;
      const start = cursor;
      cursor += sweep;
      return {
        ...d,
        start,
        end: cursor,
        share: total > 0 ? d.value / total : 0,
      };
    });
  }, [data, total]);

  const active = segments.find((s) => s.key === selected) ?? null;

  if (!total) {
    return (
      <View
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Svg width={size} height={size}>
          <Circle
            cx={cx}
            cy={cy}
            r={(outer + inner) / 2}
            stroke={colors.skeleton}
            strokeWidth={outer - inner}
            fill="none"
          />
        </Svg>
        <View style={{ position: 'absolute', alignItems: 'center' }}>
          <Txt variant="caption" tone="faint">
            No data
          </Txt>
        </View>
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G>
          {segments.map((s) => {
            const dim = active !== null && active.key !== s.key;
            const end = Math.max(s.start, s.end - gap);
            return (
              <Path
                key={s.key}
                d={arcPath(cx, cy, outer, inner, s.start, end)}
                fill={s.color}
                opacity={dim ? 0.28 : 1}
                onPress={() => setSelected(selected === s.key ? null : s.key)}
              />
            );
          })}
        </G>
      </Svg>

      <Pressable
        onPress={() => setSelected(null)}
        style={{
          position: 'absolute',
          left: inner * 0.4,
          top: inner * 0.4,
          right: inner * 0.4,
          bottom: inner * 0.4,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Txt variant="caption" tone="faint" numberOfLines={1}>
          {active ? active.label : centerLabel}
        </Txt>
        <Txt variant="heading" numeric numberOfLines={1}>
          {formatMoney(active ? active.value : total, currency, {
            compact: true,
          })}
        </Txt>
        {active ? (
          <Txt variant="caption" tone="muted" numeric>
            {Math.round(active.share * 100)}%
          </Txt>
        ) : null}
      </Pressable>
    </View>
  );
}

/** Legend — identity is never carried by color alone. */
export function ChartLegend({
  items,
  currency,
  columns = 1,
}: {
  items: { key: string; label: string; value: number; color: string }[];
  currency: string;
  columns?: number;
}) {
  return (
    <View style={{ gap: 10, flex: 1 }}>
      {items.map((item) => (
        <View
          key={item.key}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            width: columns > 1 ? `${100 / columns}%` : undefined,
          }}>
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 3,
              backgroundColor: item.color,
            }}
          />
          <Txt variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
            {item.label}
          </Txt>
          <Txt variant="caption" numeric>
            {formatMoney(item.value, currency, { compact: true })}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Grouped bars — income vs expense across months                              */
/* -------------------------------------------------------------------------- */

export type MonthPoint = { key: string; income: number; expense: number };

export function MonthlyBars({
  data,
  currency,
  height = 190,
  width,
}: {
  data: MonthPoint[];
  currency: string;
  height?: number;
  width: number;
}) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<string | null>(null);

  const padTop = 26;
  const padBottom = 24;
  const plotHeight = height - padTop - padBottom;
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const slot = width / Math.max(1, data.length);
  const barWidth = Math.min(14, slot / 3.4);
  const radius = 4;

  const y = (value: number) => padTop + plotHeight - (value / max) * plotHeight;
  const active = data.find((d) => d.key === selected) ?? null;

  return (
    <View>
      <Svg width={width} height={height}>
        {/* Recessive baseline + one midline; no full grid. */}
        {[0, 0.5, 1].map((t) => (
          <Line
            key={t}
            x1={0}
            x2={width}
            y1={padTop + plotHeight * t}
            y2={padTop + plotHeight * t}
            stroke={colors.grid}
            strokeWidth={1}
          />
        ))}

        {data.map((d, i) => {
          const center = i * slot + slot / 2;
          const dim = active !== null && active.key !== d.key;
          /* 2px surface gap between the two adjacent fills. */
          const incomeX = center - barWidth - 1;
          const expenseX = center + 1;

          return (
            <G key={d.key} onPress={() => setSelected(selected === d.key ? null : d.key)}>
              {/* Full-height hit target, wider than the marks themselves. */}
              <Rect x={i * slot} y={0} width={slot} height={height} fill="transparent" />
              <Rect
                x={incomeX}
                y={y(d.income)}
                width={barWidth}
                height={Math.max(2, padTop + plotHeight - y(d.income))}
                rx={radius}
                fill={colors.income}
                opacity={dim ? 0.3 : 1}
              />
              <Rect
                x={expenseX}
                y={y(d.expense)}
                width={barWidth}
                height={Math.max(2, padTop + plotHeight - y(d.expense))}
                rx={radius}
                fill={colors.expense}
                opacity={dim ? 0.3 : 1}
              />
              <SvgText
                x={center}
                y={height - 6}
                fontSize={11}
                fontWeight="600"
                fill={dim ? colors.textFaint : colors.textMuted}
                textAnchor="middle">
                {shortMonthLabel(d.key)}
              </SvgText>
            </G>
          );
        })}

        {/* Selective direct label: the selected month, else the most recent. */}
        {(() => {
          const point = active ?? data[data.length - 1];
          if (!point) return null;
          const i = data.indexOf(point);
          const center = i * slot + slot / 2;
          const top = Math.min(y(point.income), y(point.expense));
          return (
            <SvgText
              x={Math.max(28, Math.min(width - 28, center))}
              y={top - 9}
              fontSize={11}
              fontWeight="700"
              fill={colors.text}
              textAnchor="middle">
              {formatMoney(point.income - point.expense, currency, {
                compact: true,
              })}
            </SvgText>
          );
        })()}
      </Svg>

      <View style={{ flexDirection: 'row', gap: 16, marginTop: 10 }}>
        <LegendDot color={colors.income} label="Income" />
        <LegendDot color={colors.expense} label="Expenses" />
        <Txt variant="caption" tone="faint" style={{ marginLeft: 'auto' }}>
          net shown above
        </Txt>
      </View>
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: color }} />
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Meter — a single magnitude against a target                                 */
/* -------------------------------------------------------------------------- */

export function ProgressMeter({
  value,
  target,
  color,
  height = 8,
}: {
  value: number;
  target: number;
  color: string;
  height?: number;
}) {
  const { colors } = useTheme();
  const ratio = target > 0 ? Math.min(1, value / target) : 0;
  const over = target > 0 && value > target;

  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: colors.surfaceSunken,
        overflow: 'hidden',
      }}>
      <View
        style={{
          width: `${ratio * 100}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: over ? colors.expense : color,
        }}
      />
    </View>
  );
}

/** Compact 7-point trend line for the dashboard cards. */
export function Sparkline({
  values,
  color,
  width = 72,
  height = 28,
}: {
  values: number[];
  color: string;
  width?: number;
  height?: number;
}) {
  if (values.length < 2) return <View style={{ width, height }} />;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);

  const points = values.map((v, i) => ({
    x: i * step,
    y: height - 2 - ((v - min) / span) * (height - 4),
  }));

  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const area = `${d} L ${width} ${height} L 0 ${height} Z`;

  return (
    <Svg width={width} height={height}>
      <Path d={area} fill={withAlpha(color, 0.14)} />
      <Path d={d} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" />
    </Svg>
  );
}
