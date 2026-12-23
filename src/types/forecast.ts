export type CloudAssessmentStatus = 'GO' | 'MAYBE' | 'NO_GO' | 'UNKNOWN';

export type CloudForecastHour = {
  time: string;
  totalCloudPct: number | null;
  lowCloudPct: number | null;
  midCloudPct: number | null;
  highCloudPct: number | null;
};

export type CloudForecast = {
  source: 'open-meteo';
  model: string;
  latitude: number;
  longitude: number;
  fetchedAt: string;
  timezone: 'Asia/Tokyo';
  hours: CloudForecastHour[];
};

export type ForecastRequest = {
  latitude: number;
  longitude: number;
  model?: string;
  forecastDays?: number;
};
