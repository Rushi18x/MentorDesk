# 3-minute demo and submission checklist

A 26-second silent automated demonstration from the actual app is included as `mentordesk-demo.mp4`. It shows the mentor sign-in, session creation, participant arrival, shared code edit and message delivery. For your submission, follow the script below to record a longer personalized demo, including a real video call on your device.

## Before recording
- Extract ZIP and run the quick-start script.
- Open two separate browser contexts (normal window + incognito/private window).
- Make sure the microphone/camera are allowed on localhost; if unavailable, test chat/editor first.
- Do not record device passwords or browser account details.

## Demo
1. **0:00–0:25** Introduce MentorDesk and the problem: separate video and code tools fragment a mentoring session.
2. **0:25–0:50** Sign in as mentor, create a 45-minute Java session, and copy its invitation.
3. **0:50–1:15** Open invitation as student; show both participants connected.
4. **1:15–1:50** Insert starter code, type in both editors and show cursor/changes synchronizing. Explain Yjs CRDT updates with STOMP transport.
5. **1:50–2:20** Send a chat message and code snippet. Start a video call, accept, demonstrate mic/camera controls.
6. **2:20–2:45** End the session as mentor; show the student's editor becomes read-only and history remains accessible.
7. **2:45–3:00** Briefly explain Spring Boot, database persistence, JWT and role-based authorization.

## Likely viva questions

- **Why CRDT instead of replacing editor content?** Independent operations can be merged regardless of order; concurrent changes converge.
- **Why STOMP?** It provides application destinations and subscriptions on WebSocket connections.
- **What does WebRTC signaling do?** It exchanges connection metadata (SDP and ICE candidates) before peer-to-peer media transmission, or media can travel through TURN if necessary.
- **How do you protect private rooms?** A JWT authenticates each connection, and membership and permitted destination are checked on the server before real-time actions.
- **How is the code restored?** Persist incremental Yjs updates and apply them to a fresh Y.Doc; duplicate updates are idempotent.
- **Can a third student enter?** No; a pessimistic database row lock serializes claims and membership is checked for subsequent API/WS operations.
- **What are your limitations?** Single-instance broker, no untrusted-code executor, no deployment, and TURN needed for some remote connections.

## Submission

- Submit the ZIP/source repository according to your internship's rules.
- Push the source to a new GitHub repository if requested; avoid data, credentials, generated node_modules and build outputs.
- Record and submit an actual demo video after verifying on your device. See the README for PostgreSQL.
- Prepare to explain the code and any development assistance in accordance with your internship policy.
