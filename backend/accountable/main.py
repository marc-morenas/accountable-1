"""The app: start-up, shared state and the error format."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import func, select
from starlette.exceptions import HTTPException

from accountable import tables as t
from accountable.clock import Clock
from accountable.config import Settings
from accountable.db import create_tables, make_engine
from accountable.errors import AppError
from accountable.routes import router
from accountable.schemas import explain
from accountable.seed import seed

log = logging.getLogger("uvicorn.error")


def _error(status: int, detail: str) -> JSONResponse:
    return JSONResponse({"detail": detail}, status)


def create_app(settings: Settings | None = None, clock: Clock | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    clock = clock or Clock(settings.now_file)
    engine = make_engine(settings.db_path)

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        create_tables(engine)
        with engine.begin() as conn:
            # The last member can't be deleted, so no people means a new database.
            is_new = conn.scalar(select(func.count()).select_from(t.people)) == 0
            if is_new and settings.seed_when_empty:
                seed(conn, clock.now())
        yield
        engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.state.engine = engine
    app.state.clock = clock
    app.include_router(router)

    @app.middleware("http")
    async def tell_the_time(request: Request, call_next):
        # The browser uses this, not its own clock, for "Today" and "5 days overdue".
        try:
            response = await call_next(request)
        except Exception:
            log.exception("Unexpected error in %s %s", request.method, request.url.path)
            response = _error(500, "Something went wrong. Nothing was changed.")
        response.headers["X-Now"] = clock.now().isoformat(timespec="seconds")
        return response

    @app.exception_handler(AppError)
    async def app_error(_request: Request, error: AppError):
        return _error(error.status, error.detail)

    @app.exception_handler(RequestValidationError)
    async def bad_input(_request: Request, error: RequestValidationError):
        return _error(400, explain(error.errors()))

    @app.exception_handler(HTTPException)
    async def http_error(_request: Request, error: HTTPException):
        return _error(error.status_code, str(error.detail))

    return app
