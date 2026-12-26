"""Delete risk scoring and approximate Tree-sitter caller discovery."""

from __future__ import annotations

import re
from pathlib import Path

try:
    from tree_sitter_language_pack import get_parser
except Exception:  # pragma: no cover - optional fallback if wheel missing locally
    get_parser = None


def risk(bug_linked: bool, callers: int, tested: bool) -> tuple[int, str]:
    """Compute delete risk hint matching the WhyCode design formula."""
    score = 40 * int(bug_linked) + 6 * min(callers, 5) + 30 * int(not tested)
    level = "high" if score >= 65 else "medium" if score >= 35 else "low"
    return score, level


_DEF_RE = re.compile(r"^\s*(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(")
_JS_FUNC_RE = re.compile(r"\bfunction\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(")


def find_enclosing_function(source: str, target_line: int) -> str | None:
    """Return the nearest function name enclosing `target_line` (1-indexed)."""
    lines = source.splitlines()
    end = min(target_line, len(lines))
    for idx in range(end - 1, -1, -1):
        match = _DEF_RE.search(lines[idx]) or _JS_FUNC_RE.search(lines[idx])
        if match:
            return match.group(1)
    return None


def _count_calls_treesitter(code: bytes, lang_name: str, func_name: str) -> int:
    if get_parser is None:
        return len(re.findall(rf"\b{re.escape(func_name)}\s*\(", code.decode("utf-8", errors="ignore")))

    try:
        parser = get_parser(lang_name)
    except Exception:
        return len(re.findall(rf"\b{re.escape(func_name)}\s*\(", code.decode("utf-8", errors="ignore")))

    tree = parser.parse(code)
    count = 0
    stack = [tree.root_node]
    while stack:
        node = stack.pop()
        if node.type in ("call", "call_expression"):
            callee = node.child_by_field_name("function")
            if callee is not None:
                text = code[callee.start_byte : callee.end_byte].decode("utf-8", errors="ignore")
                if text == func_name or text.endswith(f".{func_name}"):
                    count += 1
        stack.extend(node.children)
    return count


_EXT_LANG = {
    ".py": "python",
    ".js": "javascript",
    ".jsx": "javascript",
    ".ts": "typescript",
    ".tsx": "tsx",
}


def analyze_line_risk(
    repo_dir: str,
    rel_path: str,
    line: int,
    bug_linked: bool,
) -> dict:
    """Estimate delete risk using bug link, approximate callers, and tests."""
    root = Path(repo_dir).resolve()
    target = (root / rel_path).resolve()
    source = target.read_text(encoding="utf-8", errors="replace") if target.is_file() else ""
    func_name = find_enclosing_function(source, line)

    callers: list[dict] = []
    tested = False

    if func_name:
        for file_path in root.rglob("*"):
            if not file_path.is_file():
                continue
            if any(part.startswith(".") or part == "node_modules" for part in file_path.parts):
                continue
            lang = _EXT_LANG.get(file_path.suffix)
            if not lang:
                continue
            raw = file_path.read_bytes()
            hits = _count_calls_treesitter(raw, lang, func_name)
            if hits <= 0:
                continue

            rel = str(file_path.relative_to(root)).replace("\\", "/")
            is_test = "test" in rel.lower() or "spec" in rel.lower()
            if is_test:
                tested = True
            elif rel != rel_path:
                callers.append({"name": func_name, "file": rel, "hits": hits})

    score, level = risk(bug_linked=bug_linked, callers=len(callers), tested=tested)
    return {
        "score": score,
        "level": level,
        "bug_linked": bug_linked,
        "function": func_name,
        "callers": callers[:12],
        "tested": tested,
        "note": "Callers are matched by function name with Tree-sitter, so treat the count as approximate.",
    }
