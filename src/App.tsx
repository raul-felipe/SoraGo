import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ForecastView } from './components/ForecastView';
import { getWeatherForecast } from './services/openMeteo';
import { searchLocations } from './services/openMeteoGeocoding';
import type { CloudForecast, JmaForecastModel } from './types/forecast';
import type { LocationSearchResult } from './types/location';
import './App.css';

type SelectedLocation = {
  name: string;
  latitude: number;
  longitude: number;
};

const DEFAULT_LOCATION: SelectedLocation = {
  name: '川崎市付近（初期地点）',
  latitude: 35.6047,
  longitude: 139.5171,
};

function locationLabel(location: LocationSearchResult): string {
  return [...new Set([location.admin1, location.admin2, location.name].filter(Boolean))].join(' ');
}

function App() {
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSearchResult[] | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const searchRequest = useRef(0);
  const [forecast, setForecast] = useState<CloudForecast | null>(null);
  const [model, setModel] = useState<JmaForecastModel>('jma_gsm');
  const [forecastLoading, setForecastLoading] = useState(true);
  const [forecastError, setForecastError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadForecast() {
      setForecastLoading(true);
      setForecastError('');
      setForecast(null);
      try {
        const data = await getWeatherForecast({
          latitude: location.latitude,
          longitude: location.longitude,
          model,
        });
        if (active) setForecast(data);
      } catch (error) {
        if (active) {
          console.error('Forecast request failed:', error);
          setForecastError('予報を取得できませんでした。時間をおいてもう一度お試しください。');
        }
      } finally {
        if (active) setForecastLoading(false);
      }
    }
    void loadForecast();
    return () => { active = false; };
  }, [location, model, retry]);

  function selectModel(nextModel: JmaForecastModel) {
    if (model === nextModel) return;
    setForecast(null);
    setForecastError('');
    setForecastLoading(true);
    setModel(nextModel);
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const request = ++searchRequest.current;
    setResults(null);
    setSearchError('');
    if (Array.from(query.trim()).length < 2) {
      setSearchLoading(false);
      setSearchError('地名または郵便番号を2文字以上入力してください。');
      return;
    }
    setSearchLoading(true);
    try {
      const matches = await searchLocations(query);
      if (request === searchRequest.current) setResults(matches);
    } catch (error) {
      if (request === searchRequest.current) {
        console.error('Location search failed:', error);
        setSearchError('場所を検索できませんでした。時間をおいてもう一度お試しください。');
      }
    } finally {
      if (request === searchRequest.current) setSearchLoading(false);
    }
  }

  function selectLocation(result: LocationSearchResult) {
    searchRequest.current += 1;
    const name = locationLabel(result);
    setForecast(null);
    setForecastError('');
    setForecastLoading(true);
    setLocation({ name, latitude: result.latitude, longitude: result.longitude });
    setQuery(name);
    setResults(null);
    setSearchError('');
    setSearchLoading(false);
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div>
          <p className="brand-eyebrow">空を見上げよう</p>
          <h1>SoraGo <span>ソラゴー</span></h1>
          <p className="site-description">星空観測のための雲量予報</p>
        </div>
        <span className="header-badge">日本の空を、もっと身近に。</span>
      </header>

      <main>
        <section className="location-section" aria-labelledby="location-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">場所を探す</p>
              <h2 id="location-title">観測場所</h2>
            </div>
          </div>
          <form className="search-form" onSubmit={handleSearch}>
            <label htmlFor="place-search">地名・郵便番号</label>
            <div className="search-controls">
              <input
                id="place-search"
                type="search"
                value={query}
                placeholder="例：東京都、横浜"
                autoComplete="off"
                onChange={(event) => {
                  searchRequest.current += 1;
                  setQuery(event.target.value);
                  setResults(null);
                  setSearchError('');
                  setSearchLoading(false);
                }}
              />
              <button type="submit" disabled={searchLoading}>
                {searchLoading ? '検索中…' : '検索'}
              </button>
            </div>
            <p className="input-hint">日本の地名または郵便番号を入力してください。見つからない場合は正式な地名やローマ字もお試しください。</p>
          </form>

          <div aria-live="polite">
            {searchError && <p className="message error-message" role="alert">{searchError}</p>}
            {results && results.length === 0 && (
              <p className="message">該当する場所が見つかりませんでした。別の地名をお試しください。</p>
            )}
            {results && results.length > 0 && (
              <div className="search-results">
                <p>候補から観測場所を選択してください</p>
                <ul>
                  {results.map((result) => (
                    <li key={result.id}>
                      <button type="button" onClick={() => selectLocation(result)}>
                        <span>{locationLabel(result)}</span>
                        <small>{result.latitude.toFixed(4)}, {result.longitude.toFixed(4)}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="selected-location">
            <span className="location-marker" aria-hidden="true">●</span>
            <div>
              <span className="selected-label">選択中の場所</span>
              <strong>{location.name}</strong>
              <span className="coordinates">{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</span>
            </div>
          </div>
        </section>

        <fieldset className="model-selector" aria-describedby="model-description">
          <legend>予報モデル</legend>
          <div className="model-options">
            <label>
              <input type="radio" name="forecast-model" value="jma_gsm" checked={model === 'jma_gsm'} onChange={() => selectModel('jma_gsm')} />
              <span>GSM</span>
            </label>
            <label>
              <input type="radio" name="forecast-model" value="jma_msm" checked={model === 'jma_msm'} onChange={() => selectModel('jma_msm')} />
              <span>MSM</span>
            </label>
          </div>
          <p id="model-description">
            {model === 'jma_msm'
              ? 'MSMは日本周辺の高解像度予報です。予報期間は約4日間のため、それ以降は「—」で表示されます。'
              : 'GSMは全球予報です。6時間間隔のデータを1時間ごとに補間しています。'}
          </p>
        </fieldset>

        {forecastLoading && <p className="forecast-state" role="status">雲量予報を取得しています…</p>}
        {forecastError && (
          <div className="forecast-state" role="alert">
            <p>{forecastError}</p>
            <button type="button" className="retry-button" onClick={() => setRetry((value) => value + 1)}>
              再試行
            </button>
          </div>
        )}
        {forecast && <ForecastView forecast={forecast} latitude={location.latitude} longitude={location.longitude} />}
      </main>

      <footer>
        <p>予報は実際の空の状態と異なる場合があります。</p>
        <p>天気データ：<a href="https://open-meteo.com/">Open-Meteo</a> · 地名データ：<a href="https://www.geonames.org/">GeoNames</a></p>
      </footer>
    </div>
  );
}

export default App;
