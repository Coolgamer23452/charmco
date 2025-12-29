from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Literal, Optional

app = FastAPI()

#Allow your Vite frontend to call this backend from the browser, (no cors shit)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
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

@app.get("/health")
def health():
    return {"ok": True}

@app.post("/api/analyze")
def analyze(req: AnalyzeRequest):
    # Stub for now — tomorrow we plug Gemini here
    user_words = sum(len(t.text.split()) for t in req.turns if t.role == "user") #gets user transcript
    agent_words = sum(len(t.text.split()) for t in req.turns if t.role == "agent") #agent transcript

    return {
        "conversation_id": req.conversation_id,
        "score": 3,
        "label": "Moderate",
        "summary": "Stub analysis. Gemini will replace this tomorrow.",
        "did_well": "Stub.",
        "improve": "Stub.",
        "final_thoughts": f"User words: {user_words}, agent words: {agent_words}.",
    }