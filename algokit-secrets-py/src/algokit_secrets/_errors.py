class VaultError(Exception):
    """Base error for all Vault operations."""


class VaultConnectionError(VaultError):
    """Failed to connect to Vault."""

    def __init__(self, url: str, cause: Exception | None = None) -> None:
        super().__init__(f"Failed to connect to Vault at {url}")
        self.__cause__ = cause


class VaultTokenExpiredError(VaultError):
    """Vault token is expired or invalid (HTTP 403)."""

    def __init__(self) -> None:
        super().__init__("Vault token is expired or invalid (HTTP 403)")


class VaultPathNotFoundError(VaultError):
    """Secret not found at the given path (HTTP 404)."""

    def __init__(self, path: str) -> None:
        super().__init__(f'Secret not found at path "{path}" (HTTP 404)')


class VaultFieldNotFoundError(VaultError):
    """Secret exists but the requested field is absent."""

    def __init__(self, path: str, field: str) -> None:
        super().__init__(f'Secret at "{path}" does not contain field "{field}"')
