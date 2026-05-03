"""Domain errors — no HTTP concepts, just business errors."""


class DomainError(Exception):
    """Base class for domain errors."""


class NotFoundError(DomainError):
    """Entity not found."""

    def __init__(self, entity: str, identifier: str):
        self.entity = entity
        self.identifier = identifier
        super().__init__(f"{entity} not found: {identifier}")


class UserNotFoundError(NotFoundError):
    """User not found."""

    def __init__(self, user_id: str):
        super().__init__("User", user_id)


class IssueNotFoundError(NotFoundError):
    """Issue not found."""

    def __init__(self, key: str):
        super().__init__("Issue", key)
