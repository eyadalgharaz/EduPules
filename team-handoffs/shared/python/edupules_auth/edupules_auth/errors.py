class AuthError(Exception):
    """code: auth.unauthenticated (401) | auth.forbidden (403) | auth.inactive (401) | auth.provider_unavailable (503)"""

    STATUS = {"auth.unauthenticated": 401, "auth.inactive": 401, "auth.forbidden": 403, "auth.provider_unavailable": 503}

    def __init__(self, code: str, message: str = ""):
        super().__init__(message or code)
        self.code = code
        self.message = message or code

    @property
    def status(self) -> int:
        return self.STATUS.get(self.code, 401)
