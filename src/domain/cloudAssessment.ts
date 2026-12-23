import type {
  CloudAssessmentStatus,
  CloudForecastHour,
} from '../types/forecast';

export type CloudThresholds = {
  goMaximumPct: number;
  maybeMaximumPct: number;
};

export type ObservingWindow = {
  startTime: string;
  endTime: string;
  hours: CloudForecastHour[];
};

export const DEFAULT_CLOUD_THRESHOLDS: CloudThresholds = {
  goMaximumPct: 20,
  maybeMaximumPct: 50,
};

export function assessCloudCoverage(
  cloudCoveragePct: number | null,
  thresholds: CloudThresholds = DEFAULT_CLOUD_THRESHOLDS,
): CloudAssessmentStatus {
  if (cloudCoveragePct === null) {
    return 'UNKNOWN';
  }

  if (!Number.isFinite(cloudCoveragePct) || cloudCoveragePct < 0 || cloudCoveragePct > 100) {
    return 'UNKNOWN';
  }

  if (cloudCoveragePct <= thresholds.goMaximumPct) {
    return 'GO';
  }

  if (cloudCoveragePct <= thresholds.maybeMaximumPct) {
    return 'MAYBE';
  }

  return 'NO_GO';
}

export function assessForecastHour(
  hour: CloudForecastHour,
  thresholds: CloudThresholds = DEFAULT_CLOUD_THRESHOLDS,
): CloudAssessmentStatus {
  return assessCloudCoverage(hour.totalCloudPct, thresholds);
}

function isFavorable(status: CloudAssessmentStatus): boolean {
  return status === 'GO' || status === 'MAYBE';
}

function getHourTimestamp(time: string): number | null {
  const timestamp = Date.parse(time);
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function findObservingWindows(
  hours: CloudForecastHour[],
  thresholds: CloudThresholds = DEFAULT_CLOUD_THRESHOLDS,
): ObservingWindow[] {
  const windows: ObservingWindow[] = [];
  let current: CloudForecastHour[] = [];

  const closeWindow = () => {
    if (current.length === 0) {
      return;
    }

    const startTime = current[0].time;
    const endTime = current[current.length - 1].time;
    windows.push({ startTime, endTime, hours: current });
    current = [];
  };

  let previousTimestamp: number | null = null;

  for (const hour of hours) {
    const status = assessForecastHour(hour, thresholds);
    const timestamp = getHourTimestamp(hour.time);
    const isConsecutive =
      previousTimestamp !== null &&
      timestamp !== null &&
      timestamp - previousTimestamp === 60 * 60 * 1000;

    if (isFavorable(status) && (current.length === 0 || isConsecutive)) {
      current.push(hour);
    } else {
      closeWindow();
    }

    if (timestamp !== null) {
      previousTimestamp = timestamp;
    } else {
      previousTimestamp = null;
    }
  }

  closeWindow();
  return windows;
}
