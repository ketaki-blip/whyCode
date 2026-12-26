"""Clone public GitHub repos, fetch PRs/issues, build graph edges, and embed docs."""

from __future__ import annotations

import os
import re
import subprocess
from pathlib import Path

import httpx
from google import genai
from google.genai import types

from .db import get_conn

GITHUB_URL_RE = re.compile(
    r"^https://github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+?)(?:\.git)?/?$"
)
CLOSES_RE = re.compile(
    r"\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)\b",
    re.IGNORECASE,
)

EMBED_MODEL = os.getenv("EMBED_MODEL", "gemini-embedding-2")
EMBED_DIM = 768
MAX_COMMITS = int(os.getenv("MAX_COMMITS", "2000"))
REPOS_DIR = Path(os.getenv("REPOS_DIR", "/tmp/whycode_repos"))


def parse_github_url(url: str) -> tuple[str, str]:
    match = GITHUB_URL_RE.match(url.strip())
    if not match:
        raise ValueError("Only public https://github.com/owner/repo URLs are allowed.")
    return match.group(1), match.group(2)


def repo_local_path(repo_id: int) -> Path:
    REPOS_DIR.mkdir(parents=True, exist_ok=True)
    return REPOS_DIR / f"repo_{repo_id}"


def ensure_cloned(repo_id: int, url: str) -> str:
    """Ensure the repository exists on disk (Render's free disk resets on restart)."""
    dest = repo_local_path(repo_id)
    if (dest / ".git").exists():
        return str(dest)

    parse_github_url(url)
    subprocess.run(
        ["git", "clone", "--no-tags", url, str(dest)],
        check=True,
        capture_output=True,
        text=True,
        timeout=180,
    )
    return str(dest)


def _commit_count(repo_dir: str) -> int:
    out = subprocess.run(
        ["git", "-C", repo_dir, "rev-list", "--count", "HEAD"],
        check=True,
        capture_output=True,
        text=True,
        timeout=30,
    ).stdout.strip()
    return int(out)


def _read_commits(repo_dir: str, owner: str, repo: str, limit: int) -> list[dict]:
    out = subprocess.run(
        [
            "git",
            "-C",
            repo_dir,
            "log",
            f"-n{limit}",
            "--format=@@COMMIT|%H|%an|%aI|%s%n%b%n@@END",
        ],
        check=True,
        capture_output=True,
        text=True,
        errors="replace",
        timeout=60,
    ).stdout

    commits: list[dict] = []
    current: dict | None = None
    body_lines: list[str] = []

    for line in out.splitlines():
        if line.startswith("@@COMMIT|"):
            _, sha, author, date, subject = line.split("|", 4)
            current = {
                "kind": "commit",
                "ref": sha,
                "url": f"https://github.com/{owner}/{repo}/commit/{sha}",
                "title": subject[:300],
                "author": author,
                "created_at": date,
            }
            body_lines = []
        elif line == "@@END" and current is not None:
            current["body"] = "\n".join(body_lines).strip()[:4000]
            commits.append(current)
            current = None
        elif current is not None:
            body_lines.append(line)

    return commits


def _github_headers() -> dict[str, str]:
    headers = {"Accept": "application/vnd.github+json"}
    token = os.getenv("GITHUB_TOKEN", "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def _fetch_prs_and_issues(owner: str, repo: str) -> tuple[list[dict], list[dict]]:
    prs: list[dict] = []
    issues: list[dict] = []
    with httpx.Client(headers=_github_headers(), timeout=20.0) as client:
        for page in range(1, 6):
            r = client.get(
                f"https://api.github.com/repos/{owner}/{repo}/pulls",
                params={"state": "all", "per_page": 100, "page": page},
            )
            r.raise_for_status()
            batch = r.json()
            if not batch:
                break
            for item in batch:
                prs.append(
                    {
                        "kind": "pr",
                        "ref": str(item["number"]),
                        "url": item.get("html_url", ""),
                        "title": (item.get("title") or "")[:300],
                        "body": (item.get("body") or "")[:4000],
                        "author": (item.get("user") or {}).get("login", ""),
                        "created_at": item.get("created_at"),
                        "merge_commit_sha": item.get("merge_commit_sha"),
                    }
                )

        for page in range(1, 6):
            r = client.get(
                f"https://api.github.com/repos/{owner}/{repo}/issues",
                params={"state": "all", "per_page": 100, "page": page},
            )
            r.raise_for_status()
            batch = r.json()
            if not batch:
                break
            for item in batch:
                if "pull_request" in item:
                    continue
                issues.append(
                    {
                        "kind": "issue",
                        "ref": str(item["number"]),
                        "url": item.get("html_url", ""),
                        "title": (item.get("title") or "")[:300],
                        "body": (item.get("body") or "")[:4000],
                        "author": (item.get("user") or {}).get("login", ""),
                        "created_at": item.get("created_at"),
                    }
                )
    return prs, issues


def embed_texts(texts: list[str]) -> list[list[float]] | None:
    """Embed texts using Gemini; returns None if no key is configured."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or not texts:
        return None

    client = genai.Client(api_key=api_key)
    vectors: list[list[float]] = []
    batch_size = 50
    for i in range(0, len(texts), batch_size):
        chunk = [t[:2000] if t else " " for t in texts[i : i + batch_size]]
        res = client.models.embed_content(
            model=EMBED_MODEL,
            contents=chunk,
            config=types.EmbedContentConfig(output_dimensionality=EMBED_DIM),
        )
        for emb in res.embeddings or []:
            vectors.append(list(emb.values))
    return vectors


def ingest_repository(repo_id: int, url: str) -> None:
    """Background task: clone repo, load commits/PRs/issues, link graph, embed."""
    owner, repo = parse_github_url(url)

    def set_status(status: str, **fields) -> None:
        with get_conn() as conn:
            sets = ["status = %s"]
            vals: list = [status]
            for k, v in fields.items():
                sets.append(f"{k} = %s")
                vals.append(v)
            vals.append(repo_id)
            conn.execute(f"update repos set {', '.join(sets)} where id = %s", vals)

    try:
        set_status("cloning")
        repo_dir = ensure_cloned(repo_id, url)
        total_commits = _commit_count(repo_dir)
        if total_commits > MAX_COMMITS:
            set_status("error", error=f"Repo has {total_commits} commits (limit is {MAX_COMMITS}).")
            return

        set_status("commits")
        commits = _read_commits(repo_dir, owner, repo, MAX_COMMITS)
        set_status("commits", commit_count=len(commits))

        set_status("prs")
        prs, issues = _fetch_prs_and_issues(owner, repo)
        set_status("issues", pr_count=len(prs), issue_count=len(issues))

        all_docs = commits + prs + issues
        texts = [f"{d['title']}\n{d['body']}" for d in all_docs]
        vectors = embed_texts(texts)

        doc_ids: dict[tuple[str, str], int] = {}
        with get_conn() as conn:
            for idx, doc in enumerate(all_docs):
                emb = vectors[idx] if vectors and idx < len(vectors) else None
                row = conn.execute(
                    """
                    insert into docs (repo_id, kind, ref, url, title, body, author, created_at, embedding)
                    values (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                    on conflict (repo_id, kind, ref) do update set
                      title = excluded.title,
                      body = excluded.body,
                      embedding = coalesce(excluded.embedding, docs.embedding)
                    returning id
                    """,
                    (
                        repo_id,
                        doc["kind"],
                        doc["ref"],
                        doc["url"],
                        doc["title"],
                        doc["body"],
                        doc.get("author"),
                        doc.get("created_at"),
                        emb,
                    ),
                ).fetchone()
                doc_ids[(doc["kind"], doc["ref"])] = row["id"]

            # Build knowledge graph edges: commit -> PR (merged_in), PR/commit -> issue (closes).
            for pr in prs:
                pr_id = doc_ids.get(("pr", pr["ref"]))
                if not pr_id:
                    continue
                merge_sha = pr.get("merge_commit_sha")
                if merge_sha and ("commit", merge_sha) in doc_ids:
                    conn.execute(
                        "insert into edges (src, dst, rel) values (%s, %s, 'merged_in') on conflict do nothing",
                        (doc_ids[("commit", merge_sha)], pr_id),
                    )
                for issue_num in CLOSES_RE.findall(f"{pr['title']}\n{pr['body']}"):
                    issue_id = doc_ids.get(("issue", issue_num))
                    if issue_id:
                        conn.execute(
                            "insert into edges (src, dst, rel) values (%s, %s, 'closes') on conflict do nothing",
                            (pr_id, issue_id),
                        )

            for commit in commits:
                commit_id = doc_ids.get(("commit", commit["ref"]))
                if not commit_id:
                    continue
                for issue_num in CLOSES_RE.findall(f"{commit['title']}\n{commit['body']}"):
                    issue_id = doc_ids.get(("issue", issue_num))
                    if issue_id:
                        conn.execute(
                            "insert into edges (src, dst, rel) values (%s, %s, 'closes') on conflict do nothing",
                            (commit_id, issue_id),
                        )

            conn.execute(
                """
                update repos
                set status = 'indexed', commit_count = %s, pr_count = %s, issue_count = %s,
                    error = null, indexed_at = now()
                where id = %s
                """,
                (len(commits), len(prs), len(issues), repo_id),
            )
    except Exception as exc:
        set_status("error", error=str(exc)[:500])
