export type CloudAssessmentStatus = 'GO' | 'MAYBE' | 'NO_GO' | 'UNKNOWN';

export type JmaForecastModel = 'jma_gsm' | 'jma_msm';

export type CloudForecastHour = {
  time: string;
  totalCloudPct: number | null;
  lowCloudPct: number | null;
  midCloudPct: number | null;
  highCloudPct: number | null;
};

export type WeatherForecastHour = CloudForecastHour & {
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  dewPointC: number | null;
  relativeHumidityPct: number | null;
  precipitationMm: number | null;
  windSpeedMs: number | null;
  windDirectionDegrees: number | null;
};

export type CloudForecast = {
  source: 'open-meteo';
  model: string;
  latitude: number;
  longitude: number;
  fetchedAt: string;
  timezone: 'Asia/Tokyo';
  units: {
    cloudCover: '%';
    temperature: '°C';
    relativeHumidity: '%';
    precipitation: 'mm';
    windSpeed: 'm/s';
    windDirection: '°';
  };
  hours: WeatherForecastHour[];
};

export type ForecastRequest = {
  latitude: number;
  longitude: number;
  model?: string;
  forecastDays?: number;
};
