import type { ChartOptions } from 'chart.js';
import type { ChartPalette } from '../services/chart-theme';

export function barOptions(
  palette: ChartPalette,
  config: { horizontal?: boolean; stacked?: boolean; legend?: boolean } = {},
): ChartOptions<'bar'> {
  const { horizontal = false, stacked = false, legend = false } = config;

  const valueAxis = {
    beginAtZero: true,
    stacked,
    ticks: { color: palette.muted, precision: 0 },
    grid: { color: palette.grid },
    border: { display: false },
  };
  const categoryAxis = {
    stacked,
    ticks: { color: palette.muted, maxRotation: 0, autoSkip: true },
    grid: { display: false },
    border: { display: false },
  };

  return {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: horizontal ? 'y' : 'x',
    plugins: {
      legend: {
        display: legend,
        position: 'bottom',
        labels: { color: palette.text, usePointStyle: true, boxWidth: 8 },
      },
    },
    scales: horizontal
      ? { x: valueAxis, y: categoryAxis }
      : { x: categoryAxis, y: valueAxis },
  };
}
