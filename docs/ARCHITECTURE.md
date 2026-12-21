# System design

## Logical architecture

```mermaid
flowchart LR
    M[Mentor browser] --- F[Next.js workspace]
    S[Student browser] --- F
    F -->|JWT REST requests| R[Spring REST controllers]
    F <-->|Authenticated STOMP frames| W[Spring WebSocket broker]
    R --> A[Auth and session services]
    W --> A
    A --> P[JPA repositories]
    P --> DB[(PostgreSQL / H2)]
    M <-->|WebRTC encrypted media| S
    M -.->|ICE gathering| T[STUN / optional TURN]
    S -.-> T
```

**Editor pipeline:** Monaco editor ↔ y-monaco binding ↔ Y.Text CRDT ↔ encoded incremental updates ↔ Spring STOMP ↔ other participant. Updates are stored in SQL and retrieved by an authorized participant on reconnect.

The browser's awareness protocol sends cursor positions with Yjs relative positions rather than plaintext offsets. Awareness updates are ephemeral, not persisted. Remote selections are styled with a peer caret. WebRTC offer, answer and ICE candidates share the same session-scoped STOMP channel. Screenshare replaces the outbound video track.

## Session lifecycle

```mermaid
stateDiagram-v2
    [*] --> Scheduled: Mentor chooses future time
    [*] --> Waiting: Starts now
    Scheduled --> Waiting: Start time reached / no student
    Scheduled --> Live: Start time reached / student claimed
    Waiting --> Live: Student claims invite
    Scheduled --> Ended: Mentor cancels / time expires
    Waiting --> Ended: Mentor ends / time expires
    Live --> Ended: Mentor ends / time expires
    Ended --> [*]
```

Read access remains available to the two participants after the session ends. Mutating room operations must occur in the session's permitted time window. Both the client and server enforce this, with the server as the authority.

## Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : mentor_id
    USERS o|--o{ SESSIONS : student_id
    SESSIONS ||--o{ MESSAGES : session_id
    SESSIONS ||--o{ CODE_UPDATES : session_id
    USERS {
        string id PK
        string email UK
        string name
        string password_hash
        string role
    }
    SESSIONS {
        string id PK
        string title
        string mentor_id
        string student_id
        timestamp starts_at
        timestamp ends_at
        timestamp ended_at
        string language
    }
    MESSAGES {
        long id PK
        string session_id
        string sender_id
        string sender_name
        string kind
        text body
        timestamp sent_at
    }
    CODE_UPDATES {
        long id PK
        string session_id
        text data
    }
```

IDs are service-managed logical references (not explicit foreign-key constraints in this MVP). A system message uses the reserved sender ID "system". The participant IDs are UUIDs and normal users cannot assign another person's ID. The session record is locked during joins, changes and end operations to serialize authorization-sensitive writes.

## Security

- Passwords hashed with BCrypt, never returned.
- Signed HS256 JWT with expiry and issuer validation for REST and authentication of STOMP CONNECT.
- REST and STOMP operations check membership; subscribe/send destinations are whitelisted.
- Participants cannot send directly to arbitrary broker topics.
- Room authorization is based on stored account and session membership; student cannot create/end rooms and only one student can claim a private invitation.
- No server-side execution of user code.

## Scaling considerations

The simple STOMP broker and transactional CRDT update log are intentionally suitable for a single instance. Production improvements include a broker relay, periodic CRDT compaction, rate limits, bounded message history/pagination, explicit foreign keys/migrations, TURN credential provisioning, registration policies, monitoring, and automated load and security tests.
