# Deploying Tema Tech on Render (free)

One Render web service runs the API and serves the website, so no Vercel is needed.

1. Sign in at render.com with GitHub. New > Blueprint > pick this repository (branch `main`).
2. Render reads `render.yaml`. When asked, enter `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters). This becomes the first Super Admin.
3. Wait for the first deploy (a few minutes). Open the `.onrender.com` link.
4. Sign in with the admin details. In Site studio use "Load sample content" to fill the site for a demonstration.

Free plan limits: the service sleeps after about 15 minutes without visitors (the first load then takes up to a minute),
and the database is stored on temporary disk, so everything added is reset whenever the service restarts or redeploys.
Use this for demonstrations only. For real use, move to a paid instance with a persistent disk (set `DB_PATH` to the disk path).
