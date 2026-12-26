"""Git line history and timeline extraction."""

from __future__ import annotations

import subprocess
from pathlib import Path


def _safe_repo_path(repo_dir: str, rel_path: str) -> Path:
    root = Path(repo_dir).resolve()
    target = (root / rel_path).resolve()
    if not str(target).startswith(str(root)):
        raise ValueError("Invalid file path outside repository.")
    return target


def read_repo_file(repo_dir: str, path: str) -> str:
    """Safely read a UTF-8 file from the cloned repository."""
    target = _safe_repo_path(repo_dir, path)
    if not target.is_file():
        raise FileNotFoundError(path)
    return target.read_text(encoding="utf-8", errors="replace")


def get_head_sha(repo_dir: str) -> str:
    out = subprocess.run(
        ["git", "-C", repo_dir, "rev-parse", "HEAD"],
        capture_output=True,
        text=True,
        errors="replace",
        check=True,
        timeout=15,
    ).stdout.strip()
    return out


def line_history(repo_dir: str, path: str, line: int) -> list[str]:
    """Return commit SHAs that modified the given line, newest first."""
    _safe_repo_path(repo_dir, path)
    if line < 1:
        raise ValueError("Line number must be >= 1.")

    out = subprocess.run(
        ["git", "-C", repo_dir, "log", f"-L{line},{line}:{path}", "--format=@@SHA %H"],
        capture_output=True,
        text=True,
        errors="replace",
        check=True,
        timeout=60,
    ).stdout
    return [ln.split()[1] for ln in out.splitlines() if ln.startswith("@@SHA ")]


def line_timeline(repo_dir: str, path: str, line: int, limit: int = 20) -> list[dict]:
    """Return ordered commits touching a line with metadata and diff snippet."""
    _safe_repo_path(repo_dir, path)
    if line < 1:
        raise ValueError("Line number must be >= 1.")

    out = subprocess.run(
        [
            "git",
            "-C",
            repo_dir,
            "log",
            f"-n{limit}",
            f"-L{line},{line}:{path}",
            "--format=@@ENTRY|%H|%h|%an|%aI|%s",
        ],
        capture_output=True,
        text=True,
        errors="replace",
        check=True,
        timeout=60,
    ).stdout

    entries: list[dict] = []
    current: dict | None = None
    diff_lines: list[str] = []

    def flush() -> None:
        if current is not None:
            current["diff"] = "\n".join(diff_lines).strip()
            entries.append(current)

    for raw in out.splitlines():
        if raw.startswith("@@ENTRY|"):
            flush()
            diff_lines = []
            parts = raw.split("|", 5)
            current = {
                "sha": parts[1],
                "short_sha": parts[2],
                "author": parts[3],
                "date": parts[4],
                "message": parts[5] if len(parts) > 5 else "",
            }
        elif current is not None:
            diff_lines.append(raw)

    flush()
    entries.reverse()  # Oldest -> newest for horizontal timeline slider.
    return entries
