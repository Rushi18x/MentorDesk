# Verification record

The following checks were executed against this project in the development environment, using Java 21, Node.js 24, the local H2 database, and a Chromium headless browser.

| Check | Result |
| --- | --- |
| Next.js production build and TypeScript checks | Passed |
| Node Yjs unit test: concurrent edits, duplicate operation, restore | Passed |
| Java compile | Passed (Eclipse Compiler for Java, target Java 21) |
| Spring Boot integration test: authenticated REST, role checks, join capacity, chat/code persistence and ending | Passed (JUnit console) |
| Executable Java archive starts with four JPA repositories | Passed |
| Live REST + two genuine STOMP clients | Passed |
| Real concurrent Yjs updates converge via Spring broker | Passed |
| Persisted chat, code snippets, language change, signaling relay, authorized history and end notification | Passed |
| Unauthorized REST access / WebSocket room subscription | Passed |
| File-backed H2 session and chat system message retained after restarting backend | Passed |
| Browser mentor and student sign-in, create/join, Monaco edit/caret synchronization, message delivery, end/history | Passed |
| Browser WebRTC offer / accept, local microphone toggle and hangup | Passed |
| WebRTC peer-to-peer media connection | Not confirmed: the restricted headless environment did not establish a media connection. Verify with two real browsers/devices; TURN may be required. |
| PostgreSQL runtime profile | Configured with PostgreSQL JDBC and compose setup, not live-tested here (server unavailable). |
| Production cloud deployment | Not performed. |

Run `npm run test:live` from frontend while a local backend with demo data is running to verify REST and STOMP. The script creates test sessions and an outsider test account.

The Maven lifecycle could not complete with the JRE-only system (no javac). The distributed backend archive was compiled with Eclipse's Java compiler, bundled with Java runtime dependencies and Spring Boot's launcher, and independently tested. A normal Java 21+ JDK with Maven can build the source using the provided pom.xml. JUnit was run with a Mockito Java agent in the test environment.

## Current constraints

- The deployment uses a single-instance in-memory STOMP broker; the SQL database holds durable data.
- The CRDT log is append-only and suitable for small sessions; production use needs compaction and input/resource limits.
- An invite grants the first authenticated student who receives it membership; share it only with the intended student.
- This MVP uses a browser session-storage JWT with an eight-hour expiry. Configure stronger production controls and a stable secret before deployment.
- WebRTC needs a secure browser context (localhost or HTTPS), camera/mic permission, and suitable network connectivity. Actual camera and audio transmission and screen sharing should be demonstrated on your own device.
- No arbitrary code execution is provided, since secure containerized sandboxes are outside this project scope.
