import { useState } from 'react'
import './App.css'
import { getWeatherForecast } from "./services/openMeteo";

function App() {
  const [forecast, setForecast] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGetForecast() {
    setLoading(true);
    setError("");
    setForecast(null);

    try {
      const data = await getWeatherForecast({
        latitude: 35.6047,
        longitude: 139.5171,
      });

      setForecast(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unknown error"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: "20px" }}>
      <h1>SoraGo 🌌</h1>

      <button onClick={handleGetForecast} disabled={loading}>
        {loading ? "取得中..." : "天気予報を取得"}
      </button>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {forecast && (
        <div>
          <h2>Forecast Result</h2>

          <pre>
            {JSON.stringify(forecast, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export default App;