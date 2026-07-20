import datetime

from typing import List, Optional, Tuple

from data.connection import db_cursor
from data.users import User

from psycopg2.errors import UniqueViolation


def add_rebloom(*, rebloomer: User, bloom_id: int) -> None:
    """Records that `rebloomer` has re-bloomed `bloom_id`.

    Re-bloomming the same bloom more than once is treated as an idempotent
    no-op (matching the existing `follow` behaviour in data/follows.py).
    """
    with db_cursor() as cur:
        try:
            cur.execute(
                "INSERT INTO reblooms (bloom_id, rebloomer_id, rebloom_timestamp) VALUES (%(bloom_id)s, %(rebloomer_id)s, %(timestamp)s)",
                dict(
                    bloom_id=bloom_id,
                    rebloomer_id=rebloomer.id,
                    timestamp=datetime.datetime.now(datetime.UTC),
                ),
            )
        except UniqueViolation:
            # Already rebloomed - treat as idempotent request.
            pass


def get_rebloom_count(bloom_id: int) -> int:
    with db_cursor() as cur:
        cur.execute(
            "SELECT COUNT(*) FROM reblooms WHERE bloom_id = %s",
            (bloom_id,),
        )
        return cur.fetchone()[0]


def get_reblooms_for_user(
    username: str, *, limit: Optional[int] = None
) -> List[Tuple[int, datetime.datetime]]:
    """Returns (bloom_id, rebloom_timestamp) pairs for every bloom `username` has re-bloomed,
    newest re-bloom first."""
    kwargs = {"rebloomer_username": username}

    if limit is not None:
        limit_clause = "LIMIT %(limit)s"
        kwargs["limit"] = limit
    else:
        limit_clause = ""

    with db_cursor() as cur:
        cur.execute(
            f"""SELECT
              reblooms.bloom_id, reblooms.rebloom_timestamp
            FROM
              reblooms INNER JOIN users ON users.id = reblooms.rebloomer_id
            WHERE
              users.username = %(rebloomer_username)s
            ORDER BY reblooms.rebloom_timestamp DESC
            {limit_clause}
            """,
            kwargs,
        )
        return cur.fetchall()
