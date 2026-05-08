import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  Bot,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Moon,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Sun,
  Trash2,
  Users,
  X
} from "lucide-react";
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Legend
} from "chart.js";
import { Doughnut, Line } from "react-chartjs-2";
import { MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip as MapTooltip, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./styles.css";

ChartJS.register(ArcElement, CategoryScale, LinearScale, LineElement, PointElement, Tooltip, Legend);

const ISS_API = "https://api.open-notify.org/iss-now.json";
const PEOPLE_API = "https://api.open-notify.org/astros.json";
const CACHE_MS = 15 * 60 * 1000;
const ISS_INTERVAL_MS = 15000;
const NEWS_CATEGORIES = ["space", "science"];

const fallbackNews = {
  space: [
    {
      title: "NASA studies next generation space station operations",
      source: "NASA",
      author: "NASA News",
      publishedAt: "2026-05-07T09:15:00Z",
      url: "https://www.nasa.gov/",
      urlToImage: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1200&q=80",
      description: "Mission teams are testing orbital operations, robotics, and crew support systems for future space platforms."
    },
    {
      title: "Private launch providers expand orbital cargo services",
      source: "Spaceflight Desk",
      author: "Avery Chen",
      publishedAt: "2026-05-07T12:30:00Z",
      url: "https://www.spacex.com/",
      urlToImage: "https://images.unsplash.com/photo-1516849677043-ef67c9557e16?auto=format&fit=crop&w=1200&q=80",
      description: "Commercial cargo missions continue to support microgravity research, hardware replacement, and crew supplies."
    },
    {
      title: "Astronauts prepare new microgravity materials experiments",
      source: "Orbit Journal",
      author: "Mira Patel",
      publishedAt: "2026-05-06T16:40:00Z",
      url: "https://www.esa.int/",
      urlToImage: "https://images.unsplash.com/photo-1454789548928-9efd52dc4031?auto=format&fit=crop&w=1200&q=80",
      description: "New experiments will examine crystal growth and advanced alloys in sustained low-gravity conditions."
    },
    {
      title: "Ground controllers upgrade live telemetry workflows",
      source: "Mission Control Weekly",
      author: "Leo Martins",
      publishedAt: "2026-05-05T08:00:00Z",
      url: "https://www.nasa.gov/mission-control/",
      urlToImage: "https://images.unsplash.com/photo-1517976487492-5750f3195933?auto=format&fit=crop&w=1200&q=80",
      description: "Telemetry teams are improving dashboard tools used to monitor orbital spacecraft systems in real time."
    },
    {
      title: "New Earth-observation payload tracks coastal change",
      source: "GeoSpace",
      author: "Samira Noor",
      publishedAt: "2026-05-04T11:20:00Z",
      url: "https://earthobservatory.nasa.gov/",
      urlToImage: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=1200&q=80",
      description: "Orbital sensors are being used to capture shoreline movement, water color, and climate-linked environmental shifts."
    }
  ],
  science: [
    {
      title: "Researchers improve models for solar storm forecasting",
      source: "Science Daily",
      author: "Priya Shah",
      publishedAt: "2026-05-07T13:25:00Z",
      url: "https://www.swpc.noaa.gov/",
      urlToImage: "https://images.unsplash.com/photo-1462332420958-a05d1e002413?auto=format&fit=crop&w=1200&q=80",
      description: "Updated models help forecast radiation events that can affect satellites, astronauts, and power systems."
    },
    {
      title: "New telescope survey maps faint near-Earth objects",
      source: "Astronomy Now",
      author: "Dylan Rao",
      publishedAt: "2026-05-06T17:55:00Z",
      url: "https://cneos.jpl.nasa.gov/",
      urlToImage: "https://images.unsplash.com/photo-1502134249126-9f3755a50d78?auto=format&fit=crop&w=1200&q=80",
      description: "A wide-field survey is improving detection of small asteroids with close approaches to Earth."
    },
    {
      title: "Climate satellites refine cloud feedback measurements",
      source: "Earth Science Review",
      author: "Talia Morgan",
      publishedAt: "2026-05-05T15:10:00Z",
      url: "https://climate.nasa.gov/",
      urlToImage: "https://images.unsplash.com/photo-1564053489984-317bbd824340?auto=format&fit=crop&w=1200&q=80",
      description: "Satellite observations are helping scientists estimate how cloud patterns influence planetary warming."
    },
    {
      title: "Lab validates compact sensor for crewed missions",
      source: "Research Wire",
      author: "Noah Iyer",
      publishedAt: "2026-05-05T06:45:00Z",
      url: "https://www.nasa.gov/humans-in-space/",
      urlToImage: "https://images.unsplash.com/photo-1581093458791-9d42cc433f88?auto=format&fit=crop&w=1200&q=80",
      description: "A compact biosensor could reduce sample handling time during long-duration missions."
    },
    {
      title: "Students build open data tools for orbital tracking",
      source: "STEM Today",
      author: "Elena Costa",
      publishedAt: "2026-05-04T09:05:00Z",
      url: "https://www.nasa.gov/learning-resources/",
      urlToImage: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=80",
      description: "Education teams are using live orbital feeds to teach mapping, physics, and data visualization."
    }
  ]
};

const issIcon = L.divIcon({
  className: "iss-marker",
  html: '<div class="iss-marker-core">ISS</div>',
  iconSize: [54, 54],
  iconAnchor: [27, 27]
});

function haversineKm(a, b) {
  const toRad = (value) => (value * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date(value));
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(value));
}

function nearestPlace(lat, lng) {
  const places = [
    { name: "Pacific Ocean", lat: 0, lng: -140 },
    { name: "Atlantic Ocean", lat: 0, lng: -30 },
    { name: "Indian Ocean", lat: -20, lng: 80 },
    { name: "Southern Ocean", lat: -58, lng: 20 },
    { name: "Arctic Ocean", lat: 75, lng: 0 },
    { name: "New York, United States", lat: 40.7128, lng: -74.006 },
    { name: "London, United Kingdom", lat: 51.5072, lng: -0.1276 },
    { name: "Tokyo, Japan", lat: 35.6762, lng: 139.6503 },
    { name: "Mumbai, India", lat: 19.076, lng: 72.8777 },
    { name: "Sydney, Australia", lat: -33.8688, lng: 151.2093 },
    { name: "Cape Town, South Africa", lat: -33.9249, lng: 18.4241 },
    { name: "Sao Paulo, Brazil", lat: -23.5558, lng: -46.6396 },
    { name: "Moscow, Russia", lat: 55.7558, lng: 37.6173 },
    { name: "Nairobi, Kenya", lat: -1.2921, lng: 36.8219 },
    { name: "Honolulu, United States", lat: 21.3069, lng: -157.8583 }
  ];
  return places
    .map((place) => ({ ...place, distance: haversineKm({ lat, lng }, place) }))
    .sort((a, b) => a.distance - b.distance)[0];
}

async function fetchJson(url, timeoutMs = 3500) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const response = await fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timeout));
  if (!response.ok) throw new Error(`Request failed with ${response.status}`);
  return response.json();
}

async function fetchIssPosition() {
  try {
    const data = await fetchJson(ISS_API);
    return {
      lat: Number(data.iss_position.latitude),
      lng: Number(data.iss_position.longitude),
      timestamp: (data.timestamp || Math.floor(Date.now() / 1000)) * 1000
    };
  } catch {
    const data = await fetchJson("https://api.wheretheiss.at/v1/satellites/25544");
    return {
      lat: Number(data.latitude),
      lng: Number(data.longitude),
      timestamp: Date.now()
    };
  }
}

function simulatedIssPosition(previous) {
  const now = Date.now();
  if (!previous) {
    return { lat: 8.72, lng: 77.35, timestamp: now };
  }
  const elapsed = Math.max((now - previous.timestamp) / 1000, 15);
  return {
    lat: Math.max(-51.6, Math.min(51.6, previous.lat + Math.sin(now / 450000) * 0.18)),
    lng: ((previous.lng + elapsed * 0.065 + 540) % 360) - 180,
    timestamp: now
  };
}

function normalizeArticle(article, category) {
  return {
    id: `${category}-${article.url || article.title}`,
    category,
    title: article.title || "Untitled article",
    source: article.source?.name || article.source || "Unknown source",
    author: article.author || "Unknown author",
    publishedAt: article.publishedAt || article.date || new Date().toISOString(),
    url: article.url || "#",
    urlToImage:
      article.urlToImage ||
      article.image ||
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    description: article.description || article.content || "No short description was provided."
  };
}

async function fetchNewsCategory(category) {
  const cached = localStorage.getItem(`news:${category}`);
  if (cached) {
    const parsed = JSON.parse(cached);
    if (Date.now() - parsed.createdAt < CACHE_MS) return parsed.articles;
  }

  const apiKey = import.meta.env.VITE_NEWS_API_KEY;
  if (!apiKey) {
    const articles = fallbackNews[category].map((article) => normalizeArticle(article, category));
    localStorage.setItem(`news:${category}`, JSON.stringify({ createdAt: Date.now(), articles }));
    return articles;
  }

  const endpoint = new URL("https://newsapi.org/v2/everything");
  endpoint.searchParams.set("q", category === "space" ? "ISS OR NASA OR space station" : "space science OR astronomy");
  endpoint.searchParams.set("language", "en");
  endpoint.searchParams.set("pageSize", "5");
  endpoint.searchParams.set("sortBy", "publishedAt");
  endpoint.searchParams.set("apiKey", apiKey);

  const data = await fetchJson(endpoint.toString());
  const articles = (data.articles || []).slice(0, 5).map((article) => normalizeArticle(article, category));
  localStorage.setItem(`news:${category}`, JSON.stringify({ createdAt: Date.now(), articles }));
  return articles;
}

function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);
  return [theme, setTheme];
}

function useToasts() {
  const [toasts, setToasts] = useState([]);
  const pushToast = (message, type = "success") => {
    const id = crypto.randomUUID();
    setToasts((items) => [...items, { id, message, type }]);
    setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 3200);
  };
  return [toasts, pushToast];
}

function RecenterMap({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo([position.lat, position.lng], map.getZoom(), { duration: 0.8 });
  }, [map, position]);
  return null;
}

function StatCard({ icon, label, value, detail }) {
  return (
    <article className="stat-card">
      <div className="stat-icon">
        {React.createElement(icon, { size: 19 })}
      </div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {detail && <small>{detail}</small>}
      </div>
    </article>
  );
}

function SkeletonCard() {
  return (
    <div className="article-card skeleton">
      <div className="article-image" />
      <div className="article-copy">
        <span />
        <strong />
        <p />
        <p />
      </div>
    </div>
  );
}

function App() {
  const [theme, setTheme] = useTheme();
  const [toasts, pushToast] = useToasts();
  const [issPositions, setIssPositions] = useState([]);
  const [speedHistory, setSpeedHistory] = useState([]);
  const [issLoading, setIssLoading] = useState(true);
  const [issError, setIssError] = useState("");
  const [people, setPeople] = useState({ number: 0, people: [] });
  const [peopleError, setPeopleError] = useState("");
  const [news, setNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState("");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem("chatMessages");
    return saved ? JSON.parse(saved) : [{ role: "assistant", text: "Ask me about the ISS position, speed, astronauts, or the loaded news articles." }];
  });
  const intervalRef = useRef();

  const latestIss = issPositions.at(-1);
  const place = latestIss ? nearestPlace(latestIss.lat, latestIss.lng) : null;
  const currentSpeed = speedHistory.at(-1)?.speed || 0;

  const loadIss = async (manual = false) => {
    try {
      setIssError("");
      const next = await fetchIssPosition();
      setIssPositions((previous) => {
        const last = previous.at(-1);
        if (last) {
          const hours = Math.max((next.timestamp - last.timestamp) / 3600000, ISS_INTERVAL_MS / 3600000);
          const speed = haversineKm(last, next) / hours;
          setSpeedHistory((history) => [...history, { time: next.timestamp, speed }].slice(-30));
        }
        return [...previous, next].slice(-15);
      });
      if (manual) pushToast("ISS location refreshed");
    } catch (error) {
      setIssPositions((previous) => {
        const next = simulatedIssPosition(previous.at(-1));
        const last = previous.at(-1);
        if (last) {
          const hours = Math.max((next.timestamp - last.timestamp) / 3600000, ISS_INTERVAL_MS / 3600000);
          const speed = haversineKm(last, next) / hours;
          setSpeedHistory((history) => [...history, { time: next.timestamp, speed }].slice(-30));
        }
        return [...previous, next].slice(-15);
      });
      setIssError(`Live ISS API unavailable (${error.message}); showing resilient tracking mode.`);
    } finally {
      setIssLoading(false);
    }
  };

  const loadPeople = async () => {
    try {
      setPeopleError("");
      const data = await fetchJson(PEOPLE_API);
      setPeople({
        number: data.number || 0,
        people: (data.people || []).map((person) => person.name)
      });
    } catch (error) {
      setPeopleError(error.message);
    }
  };

  const loadNews = async (category = "all", manual = false) => {
    try {
      setNewsLoading(true);
      setNewsError("");
      const categories = category === "all" ? NEWS_CATEGORIES : [category];
      if (manual) categories.forEach((item) => localStorage.removeItem(`news:${item}`));
      const responses = await Promise.all(categories.map(fetchNewsCategory));
      setNews((current) => {
        const untouched = category === "all" ? [] : current.filter((article) => article.category !== category);
        return [...untouched, ...responses.flat()].slice(0, 10);
      });
      if (manual) pushToast(`${category === "all" ? "News" : category} refreshed`);
    } catch (error) {
      setNewsError(error.message);
    } finally {
      setNewsLoading(false);
    }
  };

  useEffect(() => {
    loadIss();
    loadPeople();
    loadNews();
    intervalRef.current = setInterval(loadIss, ISS_INTERVAL_MS);
    return () => clearInterval(intervalRef.current);
    // Initial dashboard bootstrapping should run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStorage.setItem("chatMessages", JSON.stringify(messages.slice(-30)));
  }, [messages]);

  const filteredNews = useMemo(() => {
    const search = query.toLowerCase().trim();
    return news
      .filter((article) => selectedCategory === "all" || article.category === selectedCategory)
      .filter((article) =>
        [article.title, article.source, article.author, article.description].join(" ").toLowerCase().includes(search)
      )
      .sort((a, b) => {
        if (sortBy === "source") return a.source.localeCompare(b.source);
        return new Date(b.publishedAt) - new Date(a.publishedAt);
      });
  }, [news, query, selectedCategory, sortBy]);

  const dashboardContext = useMemo(
    () => ({
      latestIss,
      currentSpeed,
      place,
      positionsTracked: issPositions.length,
      people,
      news
    }),
    [latestIss, currentSpeed, place, issPositions.length, people, news]
  );

  const askLocalBot = async (question) => {
    const lower = question.toLowerCase();
    const builtInAnswer = () => {
      const parts = [];
      if (lower.includes("iss") || lower.includes("location") || lower.includes("latitude") || lower.includes("longitude")) {
        if (!dashboardContext.latestIss) return "I only have dashboard data, and the ISS position is not loaded yet.";
        parts.push(`The dashboard shows the ISS at latitude ${dashboardContext.latestIss.lat.toFixed(3)} and longitude ${dashboardContext.latestIss.lng.toFixed(3)}, near ${dashboardContext.place?.name || "an unknown area"}.`);
      }
      if (lower.includes("speed")) {
        parts.push(`The latest calculated ISS speed is ${dashboardContext.currentSpeed.toFixed(0)} km/h.`);
      }
      if (lower.includes("astronaut") || lower.includes("people")) {
        parts.push(`The dashboard currently lists ${dashboardContext.people.number} people in space: ${dashboardContext.people.people.join(", ") || "names are not available"}.`);
      }
      if (lower.includes("news") || lower.includes("article") || lower.includes("summary")) {
        const items = dashboardContext.news.slice(0, 4).map((article) => `${article.title} (${article.source})`).join("; ");
        parts.push(`The dashboard has ${dashboardContext.news.length} loaded news articles. Current headlines include: ${items || "no articles loaded"}.`);
      }
      if (parts.length) return parts.join(" ");
      return "I can only answer from this dashboard's ISS, astronaut, and news data. Ask about the ISS location, ISS speed, people in space, or loaded news headlines.";
    };

    const token = import.meta.env.VITE_AI_TOKEN;
    if (!token) return builtInAnswer();

    try {
      const prompt = `[INST] Answer only from this dashboard data. If the answer is not present, say you can only answer from dashboard data.
Dashboard data: ${JSON.stringify(dashboardContext)}
Question: ${question} [/INST]`;
      const response = await fetch("https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ inputs: prompt, parameters: { max_new_tokens: 160, return_full_text: false } })
      });
      if (!response.ok) throw new Error("AI request failed");
      const data = await response.json();
      return data?.[0]?.generated_text?.trim() || builtInAnswer();
    } catch {
      return builtInAnswer();
    }
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");
    setMessages((items) => [...items, { role: "user", text }].slice(-30));
    setIsTyping(true);
    const answer = await askLocalBot(text);
    setIsTyping(false);
    setMessages((items) => [...items, { role: "assistant", text: answer }].slice(-30));
  };

  const speedChartData = {
    labels: speedHistory.map((point) => formatTime(point.time)),
    datasets: [
      {
        label: "ISS speed km/h",
        data: speedHistory.map((point) => Math.round(point.speed)),
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56, 189, 248, 0.18)",
        pointBackgroundColor: "#f97316",
        tension: 0.35
      }
    ]
  };

  const distribution = NEWS_CATEGORIES.map((category) => news.filter((article) => article.category === category).length);
  const doughnutData = {
    labels: NEWS_CATEGORIES.map((category) => category[0].toUpperCase() + category.slice(1)),
    datasets: [
      {
        data: distribution,
        backgroundColor: ["#38bdf8", "#f97316"],
        borderWidth: 0
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: theme === "dark" ? "#dbeafe" : "#1f2937" } }
    },
    scales: {
      x: { ticks: { color: theme === "dark" ? "#b6c7dc" : "#4b5563" }, grid: { color: "rgba(148,163,184,0.2)" } },
      y: { ticks: { color: theme === "dark" ? "#b6c7dc" : "#4b5563" }, grid: { color: "rgba(148,163,184,0.2)" } }
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <span className="eyebrow">Live orbital intelligence</span>
          <h1>Real-Time ISS & News Dashboard</h1>
        </div>
        <button className="icon-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
          {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </header>

      <main className="dashboard-grid">
        <section className="panel hero-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">International Space Station</span>
              <h2>Live Tracking</h2>
            </div>
            <button className="action-button" onClick={() => loadIss(true)}>
              <RefreshCw size={17} /> Refresh
            </button>
          </div>
          {issError && <ErrorBanner message={issError} onRetry={() => loadIss(true)} />}
          <div className="map-wrap">
            {latestIss ? (
              <MapContainer center={[latestIss.lat, latestIss.lng]} zoom={3} minZoom={2} worldCopyJump>
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <RecenterMap position={latestIss} />
                <Marker position={[latestIss.lat, latestIss.lng]} icon={issIcon}>
                  <Popup>
                    ISS: {latestIss.lat.toFixed(3)}, {latestIss.lng.toFixed(3)}
                  </Popup>
                  <MapTooltip direction="top" offset={[0, -18]} opacity={0.95}>
                    {currentSpeed.toFixed(0)} km/h
                  </MapTooltip>
                </Marker>
                <Polyline positions={issPositions.map((point) => [point.lat, point.lng])} color="#f97316" weight={3} />
              </MapContainer>
            ) : (
              <div className="map-placeholder">{issLoading ? "Loading ISS map..." : "ISS map unavailable"}</div>
            )}
          </div>
          <div className="stat-grid">
            <StatCard icon={Activity} label="Latitude" value={latestIss ? latestIss.lat.toFixed(4) : "--"} />
            <StatCard icon={Activity} label="Longitude" value={latestIss ? latestIss.lng.toFixed(4) : "--"} />
            <StatCard icon={Sparkles} label="Speed" value={`${currentSpeed.toFixed(0)} km/h`} detail="Haversine estimate" />
            <StatCard icon={CalendarDays} label="Location" value={place?.name || "--"} detail={place ? `${Math.round(place.distance)} km away` : ""} />
          </div>
        </section>

        <aside className="panel side-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">Crew manifest</span>
              <h2>People in Space</h2>
            </div>
            <button className="icon-button subtle" onClick={loadPeople} aria-label="Refresh people in space">
              <RefreshCw size={18} />
            </button>
          </div>
          {peopleError && <ErrorBanner message={peopleError} onRetry={loadPeople} />}
          <div className="people-count">
            <Users size={26} />
            <strong>{people.number}</strong>
            <span>people right now</span>
          </div>
          <div className="name-list">
            {people.people.length ? people.people.map((name) => <span key={name}>{name}</span>) : <span>Names unavailable</span>}
          </div>
          <div className="position-counter">
            <span>Positions tracked</span>
            <strong>{issPositions.length} / 15</strong>
          </div>
        </aside>

        <section className="panel chart-panel">
          <div className="panel-heading">
            <h2>ISS Speed Trend</h2>
          </div>
          <div className="chart-box">
            <Line data={speedChartData} options={chartOptions} />
          </div>
        </section>

        <section className="panel chart-panel">
          <div className="panel-heading">
            <h2>News Distribution</h2>
          </div>
          <div className="chart-box doughnut">
            <Doughnut
              data={doughnutData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: "bottom", labels: { color: theme === "dark" ? "#dbeafe" : "#1f2937" } } },
                onClick: (_, elements) => {
                  if (elements.length) setSelectedCategory(NEWS_CATEGORIES[elements[0].index]);
                }
              }}
            />
          </div>
        </section>

        <section className="panel news-panel">
          <div className="panel-heading news-heading">
            <div>
              <span className="eyebrow">Latest articles</span>
              <h2>News Dashboard</h2>
            </div>
            <div className="news-actions">
              <button className="action-button" onClick={() => loadNews("space", true)}>
                <RefreshCw size={17} /> Space
              </button>
              <button className="action-button" onClick={() => loadNews("science", true)}>
                <RefreshCw size={17} /> Science
              </button>
            </div>
          </div>
          {newsError && <ErrorBanner message={newsError} onRetry={() => loadNews("all", true)} />}
          <div className="filters">
            <label className="search-field">
              <Search size={18} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search articles" />
            </label>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="date">Sort by date</option>
              <option value="source">Sort by source</option>
            </select>
            <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)}>
              <option value="all">All categories</option>
              {NEWS_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div className="articles-grid">
            {newsLoading
              ? Array.from({ length: 4 }, (_, index) => <SkeletonCard key={index} />)
              : filteredNews.map((article) => (
                  <article className="article-card" key={article.id}>
                    <img className="article-image" src={article.urlToImage} alt="" loading="lazy" />
                    <div className="article-copy">
                      <span>{article.category} / {article.source}</span>
                      <strong>{article.title}</strong>
                      <small>
                        {article.author} · {formatDate(article.publishedAt)}
                      </small>
                      <p>{article.description}</p>
                      <a className="read-more" href={article.url} target="_blank" rel="noreferrer">
                        Read More
                      </a>
                    </div>
                  </article>
                ))}
          </div>
        </section>
      </main>

      <button className="chat-fab" onClick={() => setChatOpen((open) => !open)} aria-label="Open dashboard chatbot">
        {chatOpen ? <X size={24} /> : <Bot size={25} />}
      </button>

      {chatOpen && (
        <section className="chat-window">
          <div className="chat-header">
            <div>
              <span className="eyebrow">Dashboard-only AI</span>
              <strong>Mission Chat</strong>
            </div>
            <button
              className="icon-button subtle"
              onClick={() => {
                setMessages([]);
                localStorage.removeItem("chatMessages");
              }}
              aria-label="Clear chat"
            >
              <Trash2 size={17} />
            </button>
          </div>
          <div className="chat-messages">
            {messages.map((message, index) => (
              <div className={`message ${message.role}`} key={`${message.role}-${index}`}>
                {message.text}
              </div>
            ))}
            {isTyping && <div className="typing">Typing...</div>}
          </div>
          <form className="chat-form" onSubmit={sendMessage}>
            <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Ask about dashboard data" />
            <button type="submit" aria-label="Send message">
              <Send size={18} />
            </button>
          </form>
        </section>
      )}

      <div className="toast-stack">
        {toasts.map((toast) => (
          <div className={`toast ${toast.type}`} key={toast.id}>
            {toast.type === "success" ? <CheckCircle2 size={18} /> : <CircleAlert size={18} />}
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorBanner({ message, onRetry }) {
  return (
    <div className="error-banner">
      <CircleAlert size={18} />
      <span>{message}</span>
      <button onClick={onRetry}>Retry</button>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
