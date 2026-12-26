"""WhyCode FastAPI application."""

from __future__ import annotations

import hashlib
import json
import os
import time
from collections import defaultdict, deque

from fastapi import BackgroundTasks, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .answer import explain_line
from .db import get_conn
from .history import get_head_sha, line_history, line_timeline, read_repo_file
from .ingest import ensure_cloned, ingest_repository, parse_github_url
from .retrieve import retrieve_evidence
from .risk import analyze_line_risk

RATE_LIMIT_PER_MIN = int(os.getenv("RATE_LIMIT_PER_MIN", "20"))
_request_log: dict[str, deque[float]] = defaultdict(deque)

app = FastAPI(title="WhyCode API", version="1.0.0")

frontend_origin = os.getenv("FRONTEND_ORIGIN", "https://whycode-one.vercel.app").strip()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin, "http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


def _check_rate_limit(request: Request) -> None:
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    bucket = _request_log[ip]
    while bucket and now - bucket[0] > 60:
        bucket.popleft()
    if len(bucket) >= RATE_LIMIT_PER_MIN:
        raise HTTPException(
            status_code=429,
            detail="The free AI limit is used up. Demo cases still work.",
        )
    bucket.append(now)


class RepoCreateRequest(BaseModel):
    url: str = Field(..., description="Public https://github.com/owner/repo URL")


class WhyRequest(BaseModel):
    path: str
    line: int = Field(..., ge=1)
    question: str = "Why does this line exist?"


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/repos")
def create_repo(body: RepoCreateRequest, background: BackgroundTasks, request: Request) -> dict:
    _check_rate_limit(request)
    try:
        owner, name = parse_github_url(body.url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    canonical_url = f"https://github.com/{owner}/{name}"
    with get_conn() as conn:
        existing = conn.execute(
            "select id, url, status, commit_count, pr_count, issue_count from repos where url = %s",
            (canonical_url,),
        ).fetchone()
        if existing:
            return existing

        created = conn.execute(
            "insert into repos (url, status) values (%s, 'queued') returning id, url, status",
            (canonical_url,),
        ).fetchone()

    background.add_task(ingest_repository, created["id"], canonical_url)
    return created


@app.get("/repos/{repo_id}")
def get_repo_status(repo_id: int) -> dict:
    with get_conn() as conn:
        row = conn.execute(
            """
            select id, url, status, commit_count, pr_count, issue_count, error, indexed_at
            from repos where id = %s
            """,
            (repo_id,),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Repository not found.")
    return row


@app.get("/repos/{repo_id}/file")
def get_file(repo_id: int, path: str = Query(..., min_length=1)) -> dict:
    with get_conn() as conn:
        repo = conn.execute("select id, url from repos where id = %s", (repo_id,)).fetchone()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")

    repo_dir = ensure_cloned(repo["id"], repo["url"])
    try:
        text = read_repo_file(repo_dir, path)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="File not found.") from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {"path": path, "content": text}


@app.post("/repos/{repo_id}/why")
def why_line(repo_id: int, body: WhyRequest, request: Request) -> dict:
    _check_rate_limit(request)

    with get_conn() as conn:
        repo = conn.execute("select id, url, status from repos where id = %s", (repo_id,)).fetchone()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")

    repo_dir = ensure_cloned(repo["id"], repo["url"])
    head_sha = get_head_sha(repo_dir)
    cache_raw = f"{repo['id']}:{head_sha}:{body.path}:{body.line}:{body.question.strip().lower()}"
    cache_key = hashlib.sha256(cache_raw.encode("utf-8")).hexdigest()

    with get_conn() as conn:
        cached = conn.execute("select payload from answers where key = %s", (cache_key,)).fetchone()
        if cached:
            return cached["payload"]

    try:
        file_text = read_repo_file(repo_dir, body.path)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="File not found.") from exc

    lines = file_text.splitlines()
    if body.line > len(lines):
        raise HTTPException(status_code=400, detail=f"Line {body.line} is past end of file.")
    code_line = lines[body.line - 1]

    shas = line_history(repo_dir, body.path, body.line)
    evidence = retrieve_evidence(repo["id"], shas, body.question)
    verdict = explain_line(code_line, body.path, body.line, body.question, evidence)

    bug_linked = any(
        e["kind"] == "issue"
        or "bug" in (e.get("title") or "").lower()
        or "fix" in (e.get("title") or "").lower()
        for e in evidence
        if e["is_proof"]
    )
    risk_info = analyze_line_risk(repo_dir, body.path, body.line, bug_linked=bug_linked)

    payload = {
        "repo": repo["url"],
        "path": body.path,
        "line": body.line,
        "code": code_line,
        "verdict": verdict["verdict"],
        "confidence": verdict["confidence"],
        "citations": verdict["citations"],
        "evidence": evidence,
        "risk": risk_info,
    }

    with get_conn() as conn:
        conn.execute(
            "insert into answers (key, payload) values (%s, %s::jsonb) on conflict (key) do nothing",
            (cache_key, json.dumps(payload)),
        )

    return payload


@app.get("/repos/{repo_id}/timeline")
def timeline(repo_id: int, path: str = Query(...), line: int = Query(..., ge=1)) -> dict:
    with get_conn() as conn:
        repo = conn.execute("select id, url from repos where id = %s", (repo_id,)).fetchone()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found.")

    repo_dir = ensure_cloned(repo["id"], repo["url"])
    try:
        entries = line_timeline(repo_dir, path, line)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {"path": path, "line": line, "commits": entries}
