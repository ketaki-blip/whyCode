"""Graph-based evidence retrieval + top 5 vector matches (marked related)."""

from __future__ import annotations

from .db import get_conn
from .ingest import embed_texts


def retrieve_evidence(repo_id: int, commit_shas: list[str], question: str) -> list[dict]:
    """
    1. Start from commit SHAs touching the line.
    2. Walk edges commit -> PR -> closed issues.
    3. Append 5 closest vector docs marked as `related` (not direct proof).
    """
    evidence: list[dict] = []
    seen_ids: set[int] = set()

    with get_conn() as conn:
        if commit_shas:
            commits = conn.execute(
                """
                select id, kind, ref, url, title, body, author, created_at
                from docs
                where repo_id = %s and kind = 'commit' and ref = any(%s)
                """,
                (repo_id, commit_shas),
            ).fetchall()

            for row in commits:
                if row["id"] in seen_ids:
                    continue
                seen_ids.add(row["id"])
                evidence.append(_serialize(row, proof=True))

            # Follow merged_in and closes edges up to 2 hops.
            if seen_ids:
                hop1 = conn.execute(
                    """
                    select d.id, d.kind, d.ref, d.url, d.title, d.body, d.author, d.created_at
                    from edges e
                    join docs d on d.id = e.dst
                    where e.src = any(%s)
                    """,
                    (list(seen_ids),),
                ).fetchall()
                hop1_ids = [r["id"] for r in hop1]
                for row in hop1:
                    if row["id"] not in seen_ids:
                        seen_ids.add(row["id"])
                        evidence.append(_serialize(row, proof=True))

                if hop1_ids:
                    hop2 = conn.execute(
                        """
                        select d.id, d.kind, d.ref, d.url, d.title, d.body, d.author, d.created_at
                        from edges e
                        join docs d on d.id = e.dst
                        where e.src = any(%s)
                        """,
                        (hop1_ids,),
                    ).fetchall()
                    for row in hop2:
                        if row["id"] not in seen_ids:
                            seen_ids.add(row["id"])
                            evidence.append(_serialize(row, proof=True))

        # Vector similarity search (always labeled related, never direct proof).
        query_vecs = embed_texts([question]) if question.strip() else None
        if query_vecs:
            vec = query_vecs[0]
            related_rows = conn.execute(
                """
                select id, kind, ref, url, title, body, author, created_at
                from docs
                where repo_id = %s and embedding is not null
                order by embedding <=> %s::vector
                limit 5
                """,
                (repo_id, vec),
            ).fetchall()
            for row in related_rows:
                if row["id"] not in seen_ids:
                    seen_ids.add(row["id"])
                    evidence.append(_serialize(row, proof=False))

    return evidence


def _serialize(row: dict, proof: bool) -> dict:
    return {
        "id": f"{row['kind']}:{row['ref']}",
        "kind": row["kind"] if proof else "related",
        "ref": row["ref"][:7] if row["kind"] == "commit" else row["ref"],
        "url": row.get("url") or "",
        "title": row.get("title") or "",
        "body": (row.get("body") or "")[:1200],
        "author": row.get("author") or "",
        "date": str(row.get("created_at") or "")[:10],
        "is_proof": proof,
    }
