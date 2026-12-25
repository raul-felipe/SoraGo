import type { CloudForecastHour } from '../types/forecast';

type ForecastDay<T extends CloudForecastHour> = {
  date: string;
  hours: T[];
  hourSlots: Array<T | null>;
};

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const hourFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Tokyo',
  hour: '2-digit',
  hourCycle: 'h23',
});
const displayDateFormatter = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
});
const displayTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function groupForecastByJapanDay<T extends CloudForecastHour>(hours: T[]): ForecastDay<T>[] {
  const days = new Map<string, ForecastDay<T>>();
  for (const hour of hours) {
    const time = new Date(hour.time);
    const date = dateFormatter.format(time);
    let day = days.get(date);
    if (!day) {
      day = { date, hours: [], hourSlots: Array.from({ length: 24 }, () => null) };
      days.set(date, day);
    }
    day.hours.push(hour);
    day.hourSlots[Number(hourFormatter.format(time))] = hour;
  }
  return [...days.values()];
}

export function formatForecastDate(time: string): string {
  return displayDateFormatter.format(new Date(time));
}

export function formatForecastTime(time: string): string {
  return displayTimeFormatter.format(new Date(time));
}
