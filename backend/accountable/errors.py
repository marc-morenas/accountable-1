"""Errors that the API reports to the person using the app."""


class AppError(Exception):
    def __init__(self, status: int, detail: str):
        super().__init__(detail)
        self.status = status
        self.detail = detail


def bad_request(detail: str) -> AppError:
    return AppError(400, detail)


def not_found(what: str) -> AppError:
    return AppError(404, f"That {what} no longer exists.")


def not_allowed(detail: str) -> AppError:
    return AppError(409, detail)
