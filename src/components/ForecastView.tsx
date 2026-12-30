import { useMemo } from 'react';
import { getSkyState } from '../domain/astronomy';
import type { SkyState } from '../domain/astronomy';
import { formatForecastDate, formatForecastTime, groupForecastByJapanDay } from '../domain/forecastDisplay';
import type { CloudForecast } from '../types/forecast';

type ForecastViewProps = {
  forecast: CloudForecast;
  latitude: number;
  longitude: number;
};

const SUN_STATES: Record<SkyState['sun'], { className: string; label: string }> = {
  day: { className: 'sun-day', label: '昼' },
  twilight: { className: 'sun-twilight', label: '薄明' },
  night: { className: 'sun-dark', label: '天文夜' },
};

const MOON_STATES: Record<SkyState['moon'], { className: string; label: string }> = {
  up: { className: 'moon-up', label: '地平線上' },
  down: { className: 'moon-down', label: '地平線下' },
};

function CloudValue({ value }: { value: number | null }) {
  const hue = value === null ? null : value <= 50 ? 140 - (value / 50) * 95 : 45 - ((value - 50) / 50) * 40;
  return (
    <span
      className={`cloud-cell${value === null ? ' cloud-missing' : ''}`}
      style={hue === null ? undefined : { backgroundColor: `hsl(${hue}, 75%, 78%)` }}
    >
      {value === null ? '—' : value}
    </span>
  );
}

function formatNumber(value: number | null, decimals = 1): string {
  return value === null ? '—' : value.toFixed(decimals);
}

function windDirection(value: number | null): { arrow: string; label: string } | null {
  if (value === null) return null;
  const directions = [
    { arrow: '↑', label: '北' },
    { arrow: '↗', label: '北東' },
    { arrow: '→', label: '東' },
    { arrow: '↘', label: '南東' },
    { arrow: '↓', label: '南' },
    { arrow: '↙', label: '南西' },
    { arrow: '←', label: '西' },
    { arrow: '↖', label: '北西' },
  ];
  return directions[Math.round(value / 45) % directions.length];
}

export function ForecastView({ forecast, latitude, longitude }: ForecastViewProps) {
  const days = groupForecastByJapanDay(forecast.hours);
  const skyStates = useMemo(
    () => new Map(forecast.hours.map((hour) => [
      hour.time,
      getSkyState(hour.time, latitude, longitude),
    ])),
    [forecast.hours, latitude, longitude],
  );
  const updatedAt = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(forecast.fetchedAt));

  return (
    <div className="forecast-content">
      <div className="forecast-meta">
        <span>予報モデル：{forecast.model}</span>
        <span>取得日時：{updatedAt} JST</span>
        <span>予報格子：{forecast.latitude.toFixed(4)}, {forecast.longitude.toFixed(4)}</span>
      </div>
      <section aria-labelledby="overview-title">
        <div className="section-heading overview-heading">
          <div>
            <p className="eyebrow">雲のようす</p>
            <h2 id="overview-title">7日間の雲量</h2>
            <p className="section-description">全雲量の時間ごとの予報です。時刻はすべて日本標準時（JST）です。</p>
          </div>
          <div className="legend" aria-label="雲量の色：0パーセントから100パーセント">
            <span>0%</span><span className="legend-gradient" aria-hidden="true" /><span>100%</span>
          </div>
        </div>
        <p className="scroll-hint">横にスクロールして全時間を確認できます</p>
        <div className="surface table-scroll" tabIndex={0} role="region" aria-label="7日間の全雲量">
          <table className="overview-table">
            <thead>
              <tr>
                <th scope="col">日付</th>
                {Array.from({ length: 24 }, (_, hour) => <th key={hour} scope="col">{hour}時</th>)}
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.date}>
                  <th scope="row">{formatForecastDate(day.hours[0].time)}</th>
                  {day.hourSlots.map((hour, index) => {
                    const value = hour?.totalCloudPct ?? null;
                    return (
                      <td key={index}>
                        <CloudValue value={value} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="data-note">数値は雲量（%）です。— はデータがない時間を示します。</p>
      </section>

      <section className="details-section" aria-labelledby="details-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">時間ごとの雲量</p>
            <h2 id="details-title">詳細予報</h2>
            <p className="section-description">時間は縦方向・7日間連続表示。降水量はその時刻までの1時間の合計です。</p>
          </div>
        </div>
        <p className="data-note astronomy-note">太陽・月は選択地点の各時刻の計算値です。薄明は日没から天文夜まで（またはその逆）、月は中心の位置を示します。海抜0mと平坦な地平線を仮定しており、地形や建物は考慮していません。</p>
        <div className="astro-legend" aria-label="太陽・月のタイムラインの凡例">
          <span><i className="legend-square sun-day" aria-hidden="true" />昼</span>
          <span><i className="legend-square sun-twilight" aria-hidden="true" />薄明</span>
          <span><i className="legend-square sun-dark" aria-hidden="true" />天文夜</span>
          <span><i className="legend-square moon-up" aria-hidden="true" />月の中心が地平線上</span>
          <span><i className="legend-square moon-down" aria-hidden="true" />月の中心が地平線下</span>
        </div>
        <div className="surface table-scroll" tabIndex={0} role="region" aria-label="時間ごとの詳細予報">
          <table className="detail-table">
            <thead>
              <tr>
                <th scope="col" className="astro-column"><span className="visually-hidden">太陽</span></th>
                <th className="astro-gap" aria-hidden="true" />
                <th scope="col" className="astro-column"><span className="visually-hidden">月の中心</span></th>
                <th scope="col">時刻（JST）</th>
                <th scope="col">全雲量<br />%</th>
                <th scope="col">下層<br />%</th>
                <th scope="col">中層<br />%</th>
                <th scope="col">上層<br />%</th>
                <th scope="col">気温<br />°C</th>
                <th scope="col">体感<br />°C</th>
                <th scope="col">露点<br />°C</th>
                <th scope="col">湿度<br />%</th>
                <th scope="col">降水<br />mm</th>
                <th scope="col">風速<br />m/s</th>
                <th scope="col">風向</th>
              </tr>
            </thead>
            {days.map((day) => (
              <tbody key={day.date}>
                <tr className="date-row"><th colSpan={15} scope="colgroup">{formatForecastDate(day.hours[0].time)}</th></tr>
                {day.hours.map((hour) => {
                  const sky = skyStates.get(hour.time);
                  if (!sky) throw new Error(`Missing sky state for ${hour.time}`);
                  const sun = SUN_STATES[sky.sun];
                  const moon = MOON_STATES[sky.moon];
                  const wind = windDirection(hour.windDirectionDegrees);
                  return (
                    <tr key={hour.time}>
                      <td className="astro-column" aria-label={`太陽：${sun.label}`}><span className={`astro-track ${sun.className}`} aria-hidden="true" /></td>
                      <td className="astro-gap" aria-hidden="true" />
                      <td className="astro-column" aria-label={`月の中心：${moon.label}`}><span className={`astro-track ${moon.className}`} aria-hidden="true" /></td>
                      <th scope="row">{formatForecastTime(hour.time)}</th>
                      <td><CloudValue value={hour.totalCloudPct} /></td>
                      <td><CloudValue value={hour.lowCloudPct} /></td>
                      <td><CloudValue value={hour.midCloudPct} /></td>
                      <td><CloudValue value={hour.highCloudPct} /></td>
                      <td>{formatNumber(hour.temperatureC)}</td>
                      <td>{formatNumber(hour.apparentTemperatureC)}</td>
                      <td>{formatNumber(hour.dewPointC)}</td>
                      <td>{formatNumber(hour.relativeHumidityPct, 0)}</td>
                      <td>{formatNumber(hour.precipitationMm)}</td>
                      <td>{formatNumber(hour.windSpeedMs)}</td>
                      <td>{wind ? <span className="wind-direction" aria-label={`${wind.label}から ${hour.windDirectionDegrees}度`} title={`${wind.label}から ${hour.windDirectionDegrees}°`}>{wind.arrow}</span> : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
        <p className="data-note">— はデータがない項目です。風向の矢印は風が吹いてくる方角を示します。</p>
      </section>
    </div>
  );
}
