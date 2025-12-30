import { Routes, Route, useNavigate, useLocation, Navigate } from "react-router-dom";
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
      <header className="topbar">
        <button className="welcomeTitle brand" onClick={()=>navigate("/")}>Charmco</button>
      </header>

      <div className="bgAccent" aria-hidden="true" />

      <section className="hero">
        <h1 className="headline">Pick your perfect Retail Team</h1>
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
        <button className="welcomeTitle brand" onClick={()=>navigate("/")}>Charmco</button>
      </header>

      <section className="simWrap">
        <div className="simGrid">
          {/* Active card */}
          <button
            className="simCard"
            onClick={() => navigate("/access")}
            type="button"
          >
            <div className="simTitle">Tech Retail Specialist (flagship store)</div>
            <div className="simSub">
              Example simulation for a high-volume premium retail environment inspired by
              Apple retail (not affiliated)
            </div>
            <div className="simCta">Start simulation →</div>
          </button>

          {/* Coming soon cards */}
          <div className="simCard simDisabled" aria-disabled="true">
            <div className="simTitle">Supermarket Retail Assistant</div>
            <div className="simSub">Coming soon</div>
          </div>

          <div className="simCard simDisabled" aria-disabled="true">
            <div className="simTitle">Luxury Boutique Associate</div>
            <div className="simSub">Coming soon</div>
          </div>
        </div>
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

  const logout = () => {
  localStorage.removeItem("charmco_access");
  navigate("/access");
  };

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
      body: JSON.stringify({ conversation_id: conversationId, turns }),
    });

    if (!res.ok) throw new Error(`Backend error: ${res.status}`);
    const data = await res.json();

    navigate("/analysis", {
      state: {
        analysis: data,
        transcript: transcriptText,
      },
    });
  } catch (e) {
    console.error(e);
    alert("Analyze failed. Is backend running on :8000 and GEMINI_API_KEY set?");
  }
};

  return (
    <main className="page">
      <header className="topbar topbarRow">
        <button className="welcomeTitle brand" onClick={()=>navigate("/")}>Charmco</button>
        <button className="ghost" onClick={logout}>Logout</button>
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

//add score ring
function ScoreRing({ score }) {
  const pct = (score / 5) * 100;
  const r = 54;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;

  return (
    <div className="ringWrap">
      <svg width="140" height="140" className="ring">
        <circle cx="70" cy="70" r={r} className="ringBg" />
        <circle
          cx="70"
          cy="70"
          r={r}
          className="ringFg"
          style={{ strokeDasharray: `${dash} ${c}` }}
        />
      </svg>
      <div className="ringCenter">
        <div className="ringScore">{score}/5</div>
        <div className="ringSub">Score</div>
      </div>
    </div>
  );
}

//add analysis function
function Analysis() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const analysis = state?.analysis;
  const logout = () => {
  localStorage.removeItem("charmco_access");
  navigate("/access");
  };

  if (!analysis) {
    return (
      <main className="page">
        <header className="topbar">
          <h1 className="welcomeTitle">Welcome, Atharva</h1>
        </header>
        <section className="callWrap">
          <div className="callCard">
            <p>No analysis found. Run an interview and click Analyze.</p>
            <button className="cta" onClick={() => navigate("/interviewer")}>
              Back to interviewer
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="topbar topbarRow">
        <h1 className="welcomeTitle">Welcome, Atharva</h1>
        <button className="ghost" onClick={logout}>Logout</button>
      </header>

      <section className="resultsWrap">
        <div className="resultsCard">
          <div className="resultsTop">
            <div>
              <h2 className="resultsTitle">Interview Analysis</h2>
              <div className="resultsLabel">{analysis.label}</div>
            </div>
            <ScoreRing score={analysis.score} />
          </div>

          <div className="resultsBody">
            <div className="block">
              <h3>Synopsis</h3>
              <p>{analysis.summary}</p>
            </div>
            <div className="block">
              <h3>What you did well</h3>
              <p>{analysis.did_well}</p>
            </div>
            <div className="block">
              <h3>What to improve</h3>
              <p>{analysis.improve}</p>
            </div>
            <div className="block">
              <h3>Final thoughts</h3>
              <p>{analysis.final_thoughts}</p>
            </div>

            <div className="resultsActions">
              <button className="cta" onClick={() => navigate("/interviewer")}>
                Run another interview
              </button>
              <button className="ghost" onClick={() => navigate("/welcome")}>
                Dashboard
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

//tiny guard so people js cant go /interview
function RequireAccess({ children }) {
  const ok = localStorage.getItem("charmco_access") === "1";
  return ok ? children : <Navigate to="/access" replace />;
}

function Access() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("idle"); // idle | checking | error
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setStatus("checking");

    try {
      const res = await fetch("http://localhost:8000/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      if (!res.ok) {
        setStatus("error");
        return;
      }

      // unlock for this browser
      localStorage.setItem("charmco_access", "1");
      setStatus("idle");
      navigate("/interviewer");
    } catch {
      setStatus("error");
    }
  };

  return (
    <main className="page">
      <header className="topbar">
        <button className="welcomeTitle brand" onClick={()=>navigate("/")}>Charmco</button>
      </header>

      <section className="gateWrap">
        <div className="gateCard">
          <h2 className="gateTitle">Access required</h2>
          <p className="gateSub">
            Prototype access is limited to prevent quota abuse.
          </p>

          <form onSubmit={submit} className="gateForm">
            <input
              className="gateInput"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter access code"
              autoComplete="off"
            />
            <button className="cta ctaBig" type="submit" disabled={status === "checking"}>
              {status === "checking" ? "Checking…" : "Continue"}
            </button>
          </form>

          {status === "error" && (
            <div className="gateError">Invalid code. Try again.</div>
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
      <Route
        path="/interviewer"
        element={
          <RequireAccess>
            <Interviewer />
          </RequireAccess>
        }
      />
      <Route path="/access" element={<Access />} />
      <Route path="/analysis" element={<Analysis />} />
    </Routes>
  );
}
