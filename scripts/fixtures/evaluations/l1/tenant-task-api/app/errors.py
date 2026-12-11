"""One client-facing error type shared by the HTTP and service layers."""


class ApiError(Exception):
    """An expected failure with a stable status, code and non-leaky message."""

    def __init__(self, status, code, message, field=None):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message
        self.field = field

    def as_body(self):
        error = {"code": self.code, "message": self.message}
        if self.field is not None:
            error["field"] = self.field
        return {"error": error}
