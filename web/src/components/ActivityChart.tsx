import { useState } from 'react';
import { pluralizeRu } from '../utils/formatters';

export interface ActivityDayPoint {
  dateKey: string;
  label: string;
  sessionsCount: number;
  minutes: number;
}

export interface ActivityChartProps {
  data: ActivityDayPoint[];
}

export function ActivityChart({ data }: ActivityChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const totalSessions = data.reduce((sum, d) => sum + d.sessionsCount, 0);
  const totalMinutes = data.reduce((sum, d) => sum + d.minutes, 0);
  const activeDays = data.filter((d) => d.sessionsCount > 0).length;

  const useMinutesScale = data.some((d) => d.minutes > 0);
  const rawValues = data.map((d) => (useMinutesScale ? d.minutes : d.sessionsCount));
  const maxVal = Math.max(1, ...rawValues);

  const width = 640;
  const height = 210;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 34;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const count = Math.max(data.length, 1);
  const stepWidth = plotWidth / count;
  const barWidth = Math.min(28, Math.max(12, stepWidth * 0.58));

  const hoveredItem = hoveredIndex !== null ? data[hoveredIndex] : null;
  const gridLevels = [0, 0.5, 1];

  return (
    <div className="card chart-card">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '12px',
        }}
      >
        <div>
          <h2 className="section-title" style={{ margin: 0 }}>
            Активность за 14 дней
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            {totalSessions > 0
              ? `${totalSessions} ${pluralizeRu(totalSessions, 'тренировка', 'тренировки', 'тренировок')} · ${totalMinutes} мин · ${activeDays} ${pluralizeRu(activeDays, 'активный день', 'активных дня', 'активных дней')}`
              : 'За последние 14 дней тренировок пока не было — начните первую короткую сессию'}
          </p>
        </div>

        <div style={{ minHeight: '28px', display: 'flex', alignItems: 'center' }}>
          {hoveredItem ? (
            <span className="badge badge-pine" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {hoveredItem.label}: {hoveredItem.sessionsCount}{' '}
              {pluralizeRu(hoveredItem.sessionsCount, 'тренировка', 'тренировки', 'тренировок')},{' '}
              {hoveredItem.minutes} мин
            </span>
          ) : (
            <span className="badge badge-neutral">
              {useMinutesScale ? 'Шкала: минуты' : 'Шкала: сессии'}
            </span>
          )}
        </div>
      </div>

      <svg
        className="activity-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="График тренировочной активности за последние 14 дней"
      >
        {gridLevels.map((ratio) => {
          const y = padTop + plotHeight * (1 - ratio);
          const tickVal = Math.round(maxVal * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--border-hairline)"
                strokeWidth={ratio === 0 ? 1.5 : 1}
                strokeDasharray={ratio === 0 ? undefined : '4 4'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {data.map((item, idx) => {
          const val = useMinutesScale ? item.minutes : item.sessionsCount;
          const xCenter = padLeft + stepWidth * idx + stepWidth / 2;
          const x = xCenter - barWidth / 2;
          const hasActivity = item.sessionsCount > 0;
          const minActiveHeight = 8;
          const computedHeight = hasActivity
            ? Math.max(minActiveHeight, (val / maxVal) * plotHeight)
            : 4;
          const y = padTop + plotHeight - computedHeight;
          const isHovered = hoveredIndex === idx;
          const tooltipText = `${item.label}: ${item.sessionsCount} ${pluralizeRu(
            item.sessionsCount,
            'тренировка',
            'тренировки',
            'тренировок',
          )}, ${item.minutes} мин`;

          return (
            <g
              key={item.dateKey}
              tabIndex={0}
              role="listitem"
              aria-label={tooltipText}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              onFocus={() => setHoveredIndex(idx)}
              onBlur={() => setHoveredIndex(null)}
              style={{ cursor: 'pointer', outline: 'none' }}
            >
              <title>{tooltipText}</title>

              <rect
                x={xCenter - stepWidth / 2}
                y={padTop}
                width={stepWidth}
                height={plotHeight}
                fill="transparent"
              />

              <rect
                x={x}
                y={y}
                width={barWidth}
                height={computedHeight}
                rx={hasActivity ? 5 : 2}
                fill={
                  hasActivity
                    ? isHovered
                      ? 'var(--accent-pine-hover)'
                      : 'var(--accent-pine)'
                    : 'var(--bg-muted)'
                }
                opacity={hasActivity ? (hoveredIndex !== null && !isHovered ? 0.72 : 1) : 0.85}
              />

              {hasActivity && item.sessionsCount > 0 && (
                <text
                  x={xCenter}
                  y={Math.max(12, y - 5)}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="var(--accent-pine)"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {useMinutesScale
                    ? item.minutes > 0
                      ? `${item.minutes}м`
                      : '<1м'
                    : item.sessionsCount}
                </text>
              )}

              <text
                x={xCenter}
                y={height - 10}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight={isHovered ? '700' : '500'}
                fill={isHovered ? 'var(--text-primary)' : 'var(--text-muted)'}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
