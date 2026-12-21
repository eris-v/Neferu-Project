# Neferu Deployment Guide (Ali)

## Docker Compose (Production-style local run)

1. Ensure `backend/.env` exists (copy from `backend/.env.example` and fill in `MONGODB_URI`, `JWT_SECRET`, and optional `SMTP_USER`/`SMTP_PASS`, `RESEND_API_KEY`, `OPENROUTER_API_KEY`).
2. From the `deployment/` folder, run:

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API & Socket.IO: `http://localhost:5000`
