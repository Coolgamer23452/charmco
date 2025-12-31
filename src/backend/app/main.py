import os, json
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Literal, Optional
from fastapi import HTTPException

from google import genai
from google.genai import types

load_dotenv()  # loads backend/.env

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173","https://charmco-web-79570.web.app","https://charmco-web-79570.firebaseapp.com"],  # no trailing slash
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Turn(BaseModel):
    role: Literal["user", "agent"]
    text: str

class AnalyzeRequest(BaseModel):
    conversation_id: Optional[str] = None
    turns: List[Turn]

class Evaluation(BaseModel):
    score: int = Field(ge=1, le=5)
    label: Literal["Very poor", "Poor", "Moderate", "Very good", "Brilliant for the role"]
    summary: str
    did_well: str
    improve: str
    final_thoughts: str

@app.get("/health")
def health():
    return {"ok": True}

def format_transcript(turns: List[Turn]) -> str:
    lines = []
    for t in turns:
        role = "INTERVIEWEE" if t.role == "user" else "INTERVIEWER"
        lines.append(f"{role}: {t.text}".strip())
    return "\n".join(lines)

@app.post("/api/analyze")
def analyze(req: AnalyzeRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return {"error": "Missing GEMINI_API_KEY in backend/.env"}

    transcript = format_transcript(req.turns)

    rubric = """
    You are an interviewer-evaluator for a pre-interview AI screening system used by recruiters.

    Context:
    This transcript is a simulated pre-interview for an Apple in-store retail role (Retail Specialist / Sales & customer experience).
    The goal is to quickly identify top candidates for human interviews.

    Evaluate ONLY what is present in the transcript (no assumptions).
    Return a strict JSON object matching the schema:
    score (1-5), label, summary, did_well, improve, final_thoughts.

    Scoring labels:
    1 Very poor
    2 Poor
    3 Moderate
    4 Very good
    5 Brilliant for the role

    What “good” looks like for Apple retail:
    Customer obsession: listening, empathy, calm under pressure, friendly tone,
    Clear communication: concise answers, not rambling, logical structure,
    Sales + problem solving: identifies needs, explains options, handles objections respectfully,
    Team + reliability: collaboration, accountability, punctuality, learning mindset,
    Real examples: specific situations (customer service, conflict, teamwork, high-pressure moments),

    What to flag negatively:
    Vague answers with no examples,
    Arrogant / dismissive tone,
    Poor listening, talking over, dodging questions,
    Weak professionalism or negativity,

    Output requirements:
    summary: 2–4 sentences describing how the interview went,
    did_well: 1 paragraph with concrete evidence from the transcript,
    improve: 1 paragraph with concrete, actionable improvements,
    final_thoughts: explicitly say whether you would recommend progressing to a human interview and why.,
    Be honest (do not be overly kind). Mention specific moments/phrases where possible.
    """

    # Using JSON/structured output config so we get parsable results :contentReference[oaicite:3]{index=3}
    client = genai.Client(api_key=api_key)

    response = client.models.generate_content(
        model="gemini-2.0-flash",  # valid model id :contentReference[oaicite:4]{index=4}
        contents=[
            types.Part.from_text(text=rubric),
            types.Part.from_text(text="Transcript:\n" + transcript),
        ],
        config=types.GenerateContentConfig(
            temperature=0.2,
            response_mime_type="application/json",
            response_schema=Evaluation,  # SDK supports Pydantic schemas :contentReference[oaicite:5]{index=5}
        ),
    )

    # response.text should be JSON string due to response_mime_type :contentReference[oaicite:6]{index=6}
    data = json.loads(response.text)
    evaluation = Evaluation.model_validate(data)

    return {
        "conversation_id": req.conversation_id,
        **evaluation.model_dump(),
    }


class VerifyRequest(BaseModel):
    code: str

@app.post("/api/verify")
def verify(req: VerifyRequest):
    expected = os.getenv("ACCESS_CODE")
    if not expected:
        raise HTTPException(status_code=500, detail="Missing ACCESS_CODE on server")

    if req.code.strip() != expected.strip():
        raise HTTPException(status_code=401, detail="Invalid access code")

    return {"ok": True}