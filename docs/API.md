# API and events

Base URL: http://localhost:8080/api

All routes except health, registration and login require `Authorization: Bearer <token>`.

| Method | Path | Body / result |
|---|---|---|
| GET | /health | Service health |
| POST | /auth/register | name, email, password, role (MENTOR/STUDENT) |
| POST | /auth/login | email, password → token, user |
| GET | /auth/me | Current profile |
| GET | /sessions | Sessions owned or joined by current user |
| POST | /sessions/create | title, startsAt (ISO timestamp), durationMinutes (5-180); mentor |
| POST | /sessions/join | sessionId; student claims available invite |
| POST | /sessions/end | sessionId; mentor only |
| GET | /sessions/{id} | Session details; participants only |
| GET | /sessions/{id}/history | session, messages array, base64 CRDT updates |

## STOMP

Endpoint: ws://localhost:8080/ws or SockJS fallback at http://localhost:8080/ws-sockjs.

CONNECT uses native header `Authorization: Bearer <token>`. Subscribe to `/topic/session/{id}` and optionally `/user/queue/errors`. The server checks participation before allowing a subscribe/send.

| SEND destination under /app/room/{id}/ | Payload |
|---|---|
| sync | {clientId} signals the client can fetch its history |
| code | {data: Base64-encoded Yjs update} |
| awareness | {data: Base64-encoded Yjs awareness update} |
| chat | {body, kind: "text" or "code"} |
| language | {language} |
| signal | {description}, {candidate}, or {hangup: true} |

Broadcasts use `{type,payload}` with one type per event. Session updates include authoritative title, times, participant IDs, status and language. Code and awareness events carry sender ID and encoded update data. Incoming signal events carry the authenticated sender ID and original signaling data. Message identifiers and sender metadata are assigned by the server.
