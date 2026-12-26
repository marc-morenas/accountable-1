"""What every route needs: a transaction, the time and the current member."""

from collections.abc import Iterator
from datetime import datetime
from typing import Annotated, Any

from fastapi import Body, Depends, Header, Path, Request
from sqlalchemy import Connection

from accountable.people import current_member


def _transaction(request: Request) -> Iterator[Connection]:
    with request.app.state.engine.begin() as conn:
        yield conn


def _now(request: Request) -> datetime:
    return request.app.state.clock.now()


# "function" commits before the response is sent, so the next request sees the change.
Db = Annotated[Connection, Depends(_transaction, scope="function")]
Now = Annotated[datetime, Depends(_now)]


def _member(conn: Db, x_member_id: Annotated[str | None, Header()] = None) -> dict:
    return current_member(conn, x_member_id)


Member = Annotated[dict, Depends(_member, scope="function")]
Id = Annotated[int, Path(ge=1, le=2**53)]
Fields = Annotated[dict[str, Any], Body()]
