import { Routes, Route, useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { useConversation } from "@elevenlabs/react";
import "./App.css";

// --- typing component unchanged ---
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
  const navigate = useNavigate();
  return (
    <main className="page">
      <header className="topbar">
        <h1 className="welcomeTitle">Welcome, Atharva</h1>
      </header>

      <section className="welcomeCenter">
        
        <button className="cta ctaBig" onClick={() => navigate("/interviewer")}>
          Test your interviewer
        </button>
      </section>
    </main>
  );
}

function Interviewer() {
  const navigate = useNavigate();

  const agentId = "agent_6201kdf95az9f4qt8mcd7a1jnv1f";

  const [status, setStatus] = useState("idle"); // idle | connecting | live
  const [conversationId, setConversationId] = useState(null);
  const [turns, setTurns] = useState([]); // [{ role: "user"|"agent", text: "..." }]

  const conversation = useConversation({
    onConnect: () => console.log("Connected"),
    onDisconnect: () => console.log("Disconnected"),
    onError: (e) => console.error("ElevenLabs error:", e),

    // Collect transcript turns as they come in
    onMessage: (event) => {
      const role = event?.role; //gonna be "agent" or "user"
      const text = event?.message; //transcripts actual text

      if ((role ==="agent"||role==="user")&& typeof text ==="string" && text.trim()){
        setTurns((t)=> [...t,{role,text}]);
      }
    },
  });

  const transcriptText = useMemo(
    () => turns.map((t) => `${t.role.toUpperCase()}: ${t.text}`).join("\n"),
    [turns]
  );

  const start = async () => {
    try {
      setStatus("connecting");

      await navigator.mediaDevices.getUserMedia({ audio: true });

      const id = await conversation.startSession({
        agentId,
        connectionType: "webrtc",
      });

      setConversationId(id ?? null);
      setTurns([]); // fresh session
      setStatus("live");
    } catch (err) {
      console.error(err);
      setStatus("idle");
      alert("Could not start session. Check console + agent settings.");
    }
  };

  const end = async () => {
    try {
      await conversation.endSession();
    } finally {
      setStatus("idle");
    }
  };

  const analyze = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: conversationId,
          turns,
        }),
      });

      if (!res.ok) throw new Error(`Backend error: ${res.status}`);

      const data = await res.json();
      console.log("analysis:", data);
      alert(`Score: ${data.score} (${data.label})`);
    } catch (e) {
      console.error(e);
      alert("Analyze failed. Is backend running on :8000?");
    }
  };

  return (
    <main className="page">
      <header className="topbar">
        <h1 className="welcomeTitle">Charmco</h1>
      </header>

      <section className="callWrap">
        <div className="callCard">
          <div className="callTitleRow">
            <h2 className="callTitle">Interviewer Simulator</h2>
            <span className={`pill pill-${status}`}>{status}</span>
          </div>

          <p className="callHint">
            Click start, allow microphone access, and speak naturally.
          </p>

          <div className="callActions">
            {status !== "live" ? (
              <button className="cta ctaBig" onClick={start}>
                Start
              </button>
            ) : (
              <button className="cta ctaBig" onClick={end}>
                End
              </button>
            )}
            <button className="ghost" onClick={analyze} disabled={turns.length===0}>
              Analyze
            </button>

            <button className="ghost" onClick={() => navigate("/welcome")}>
              Back
            </button>
          </div>

          {/* Optional: show transcript while testing */}
          {turns.length > 0 && (
            <pre className="transcriptBox">{transcriptText}</pre>
          )}

          {/* Optional: show conversation id */}
          {conversationId && (
            <div className="smallMeta">conversationId: {conversationId}</div>
          )}
        </div>
      </section>
    </main>
  );
}
  

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/interviewer" element={<Interviewer />} />
    </Routes>
  );
}
