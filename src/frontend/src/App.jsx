import { Routes, Route, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "./App.css";

function TypeLine({ text, speedMs = 35, pauseAfterMs = 700 }) {
  const [shown, setShown] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      i += 1;
      setShown(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(interval);
        setTimeout(() => setDone(true), pauseAfterMs);
      }
    }, speedMs);

    return () => clearInterval(interval);
  }, [text, speedMs, pauseAfterMs]);

  return (
    <div className="subline">
      <span>{shown}</span>
      {!done && <span className="caret" aria-hidden="true" />}
    </div>
  );
}

function Landing() {
  const navigate = useNavigate();
  return (
    <main className="page">
      <section className="hero">
        <h1 className="headline">Pick your perfect staff</h1>
        <TypeLine text="Using our revolutionary pre-interview AI" />
        <button className="cta" onClick={() => navigate("/welcome")}>
          Get started
        </button>
      </section>
    </main>
  );
}

function Welcome() {
  return (
    <main className="page">
      <header className="topbar">
        <h1 className="welcomeTitle">Welcome, Atharva</h1>
      </header>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/welcome" element={<Welcome />} />
    </Routes>
  );
}