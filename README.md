# MentorDesk

**One-to-one mentor–student platform** — a private workspace for mentoring, pair programming and discussion.

MentorDesk brings a shared editor, video call and session chat into a single room. Its Java backend owns authentication, authorization, session metadata, messages and collaborative document updates. The React frontend uses Next.js, Monaco, Yjs and WebRTC.

## Quick start on macOS

Requirements: **Java 21 or later**, **Node.js 20.9 or later** (Node 22 LTS recommended), npm, and a web browser. Check with:

```bash
java -version
node -v
npm -v
```

Unzip this project, open Terminal in its root folder, then:

```bash
bash start-local.sh
```

Open **http://localhost:3000**. The backend listens at http://localhost:8080/api/health. First launch installs the frontend dependencies, so allow a few minutes. Keep the terminal open; Ctrl+C stops both processes. The included runnable Java archive does not require Maven for the demo.

### Manual start (two terminals)

Terminal 1:
```bash
cd backend
java -jar dist/mentordesk.jar
```

Terminal 2:
```bash
cd frontend
npm ci
npm run dev
```

To build the backend from source instead, install Maven (`brew install maven`) and run `mvn clean test package` inside `backend`; then launch `java -jar target/mentordesk-1.0.0.jar`.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Mentor | mentor@mentordesk.demo | DemoPass123! |
| Student | student@mentordesk.demo | DemoPass123! |

The Sign In screen also has demo buttons. You can create your own accounts. Demo users are seeded only when `DEMO_SEED=true` (enabled in the default local profile). Do not use these accounts in a public deployment.

## Try the full workflow

1. Sign in as the mentor. Create a session with a topic, duration, and optional future start.
2. Enter its workspace, click **Invite**, and copy the private link.
3. Open a separate browser/private window and paste the invite. Sign in as the student and join.
4. Insert a sample program or type in the editor. Both browsers should show the same content. Switch language or move the caret and check collaboration.
5. Send a chat message; choose **Code snippet** for formatted code.
6. Select **Start video call** and accept on the other browser. Allow camera and mic permission. Mute, switch the camera off, share the screen, or hang up.
7. End the session as the mentor. Return to the dashboard and review saved code/chat via completed sessions.

A silent, 26-second recording of the tested app is included at `docs/mentordesk-demo.mp4`. See [docs/DEMO.md](docs/DEMO.md) for a longer presentation script and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for architecture and ER diagrams.

## PostgreSQL (required stack option)

The default H2 database is persisted locally in `backend/data` for fast demonstrations. The PostgreSQL profile uses the same JPA entities.

If PostgreSQL is already installed:
```bash
createdb mentordesk
cd backend
SPRING_PROFILES_ACTIVE=postgres DB_USER=postgres DB_PASSWORD='your-local-password' DEMO_SEED=true java -jar dist/mentordesk.jar
```

For a PostgreSQL role other than `postgres`, use that role in DB_USER. If using the supplied Docker Compose configuration, run `docker compose up -d` and set DB_USER=mentordesk, DB_PASSWORD=mentordesk_dev, DB_URL=jdbc:postgresql://localhost:5432/mentordesk. The Docker credentials are local-development examples.

## Configuration

Backend environment variables:
- `PORT` (default 8080)
- `DB_URL`, `DB_USER`, `DB_PASSWORD`
- `SPRING_PROFILES_ACTIVE=postgres` selects PostgreSQL
- `JWT_SECRET`: set a stable random string of **32+ bytes** outside dev; if empty a random key is generated on each startup, so existing login tokens expire after restart
- `FRONTEND_ORIGIN`: exact allowed frontend origin (default http://localhost:3000; comma-separated origins supported)
- `DEMO_SEED` default true for H2, false for PostgreSQL

Frontend: copy `frontend/.env.example` to `frontend/.env.local` if needed. Set `NEXT_PUBLIC_API_URL` and optional TURN configuration before running/building. Production deployments must use HTTPS/WSS, disable demo users, configure a stable JWT secret, use a restricted origin, and configure authenticated TURN service as appropriate. Public browser variables are visible to users; use short-lived TURN credentials for production.

## Development & testing

```bash
cd frontend
npm test            # concurrent Yjs operations / restore
npm run typecheck
npm run build
npm run test:live   # with local backend running and demo data enabled
cd ../backend
mvn test            # Spring integration test: access control, persistence, session lifecycle
```

[API reference](docs/API.md) · [Architecture](docs/ARCHITECTURE.md) · [Demo script](docs/DEMO.md) · [Verification and limitations](docs/VERIFICATION.md).

## Design choices

The application deliberately focuses on one mentor and one student per private session. A database row lock prevents two students from claiming the same invitation. The Yjs CRDT update log provides convergence without replacing the whole source text on each keystroke. Spring's STOMP broker transports real-time events, while WebRTC media travels directly between browsers.

The editor supports Java, JavaScript, TypeScript, Python, SQL and plain text. Code execution is excluded to avoid running arbitrary untrusted programs on the application server. There is no public video recording, admin role or cloud service dependency for local usage.

This is an internship-scale MVP, not a production-grade service. Review the source, understand the implementation, and adapt details to your submission requirements. Use the demo accounts only on your own local installation.

## Project structure

```
MentorDesk/
├── backend/                   Java, Spring Boot, JPA, Security and STOMP
│   ├── dist/mentordesk.jar    Portable executable Java archive
│   ├── pom.xml
│   └── src/
├── frontend/                  Next.js / React / TypeScript
│   ├── app/
│   ├── components/
│   ├── lib/
│   └── scripts/
├── docs/
├── docker-compose.yml
└── start-local.sh
```
