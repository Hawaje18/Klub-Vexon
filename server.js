require('dotenv').config();
const express = require('express');
const session = require('express-session');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();

const CONFIG_PATH = path.join(__dirname, 'config.json');

const {
  PORT = 3000,
  GOOGLE_CLIENT_ID = '546402373221-b35itn123j2vusan3a9a3kho8f3hulak.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI = 'http://localhost:3000/auth/google/callback',
  ADMIN_EMAIL = 'wojcikpiotrek399@gmail.com',
  SESSION_SECRET = 'vexon-super-secret-session-key-change-me'
} = process.env;

if (!GOOGLE_CLIENT_SECRET) {
  console.warn('UWAGA: Brak GOOGLE_CLIENT_SECRET w zmiennych środowiskowych/.env. Uzupełnij go przed testem logowania OAuth.');
}

function loadConfig() {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return {
      siteName: 'VEXON',
      subtitle: 'Klub Minecraft 1.21+ — Anarchia.gg & Banan SMP',
      announcement: 'Witaj na stronie VEXON!',
      websiteUrl: 'https://vexonsmp.netlify.app',
      applyUrl: 'https://tally.so/r/rDlL9N',
      servers: [
        { name: 'ANARCHIA.GG', description: 'Wspólne wypady i baza.' },
        { name: 'BANAN SMP', description: 'Wspólne projekty i rozwój.' }
      ]
    };
  }
}

function saveConfig(newConfig) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(newConfig, null, 2), 'utf8');
}

function isAdminUser(user) {
  if (!user || !user.email) return false;
  return user.email.toLowerCase() === String(ADMIN_EMAIL).toLowerCase();
}

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false
    }
  })
);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

app.get('/', (req, res) => {
  const cfg = loadConfig();
  const user = req.session.user || null;
  const admin = isAdminUser(user);
  const savedNotice = req.query.saved === '1';

  const serversHtml = (cfg.servers || [])
    .map(
      (srv) => `
      <div class="server-card">
        <h3>${escapeHtml(srv.name)}</h3>
        <p>${escapeHtml(srv.description)}</p>
      </div>
    `
    )
    .join('');

  const adminPanelHtml = admin
    ? `
      <section class="panel admin-panel">
        <div class="badge-row">
          <span class="badge admin">ADMINISTRATOR</span>
          <span class="muted">Zalogowano jako: ${escapeHtml(user.email)}</span>
        </div>
        <h2>Panel Administratora VEXON</h2>
        <p class="muted">Jako administrator możesz zmienić treść strony, ogłoszenie, linki oraz serwery.</p>
        ${savedNotice ? '<div class="alert success">Zapisano zmiany w config.json!</div>' : ''}
        <form action="/admin/save" method="POST" class="admin-form">
          <label>
            Nazwa strony / klubu
            <input type="text" name="siteName" value="${escapeHtml(cfg.siteName)}" required />
          </label>
          <label>
            Podtytuł
            <input type="text" name="subtitle" value="${escapeHtml(cfg.subtitle)}" required />
          </label>
          <label>
            Ogłoszenie główne
            <textarea name="announcement" rows="3" required>${escapeHtml(cfg.announcement)}</textarea>
          </label>
          <label>
            Link do strony
            <input type="url" name="websiteUrl" value="${escapeHtml(cfg.websiteUrl)}" required />
          </label>
          <label>
            Link do rekrutacji
            <input type="url" name="applyUrl" value="${escapeHtml(cfg.applyUrl)}" required />
          </label>
          <label>
            Serwer 1 — nazwa
            <input type="text" name="server1Name" value="${escapeHtml(cfg.servers?.[0]?.name || 'ANARCHIA.GG')}" required />
          </label>
          <label>
            Serwer 1 — opis
            <input type="text" name="server1Desc" value="${escapeHtml(cfg.servers?.[0]?.description || '')}" required />
          </label>
          <label>
            Serwer 2 — nazwa
            <input type="text" name="server2Name" value="${escapeHtml(cfg.servers?.[1]?.name || 'BANAN SMP')}" required />
          </label>
          <label>
            Serwer 2 — opis
            <input type="text" name="server2Desc" value="${escapeHtml(cfg.servers?.[1]?.description || '')}" required />
          </label>
          <button type="submit" class="btn primary">Zapisz zmiany na stronie</button>
        </form>
      </section>
    `
    : '';

  res.send(`
    <!DOCTYPE html>
    <html lang="pl">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${escapeHtml(cfg.siteName)} — Oficjalna strona</title>
      <style>
        * { box-sizing: border-box; }
        body {
          margin: 0;
          font-family: Inter, Arial, sans-serif;
          background: #0b0d12;
          color: #f3f4f6;
          line-height: 1.5;
        }
        .container {
          max-width: 920px;
          margin: 0 auto;
          padding: 32px 18px 64px;
        }
        header {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          padding: 20px 24px;
          background: #131722;
          border: 1px solid #23293a;
          border-radius: 16px;
          margin-bottom: 24px;
        }
        .brand h1 {
          margin: 0;
          font-size: 28px;
          letter-spacing: 1px;
        }
        .brand p {
          margin: 4px 0 0;
          color: #9ca3af;
        }
        .auth-box {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .user-chip {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #1b2130;
          padding: 8px 12px;
          border-radius: 999px;
          border: 1px solid #2b3347;
          font-size: 14px;
        }
        .user-chip img {
          width: 28px;
          height: 28px;
          border-radius: 50%;
        }
        .panel {
          background: #131722;
          border: 1px solid #23293a;
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 24px;
        }
        .announcement {
          background: rgba(59, 130, 246, 0.12);
          border: 1px solid rgba(59, 130, 246, 0.35);
          padding: 16px 18px;
          border-radius: 12px;
          margin-bottom: 20px;
          font-size: 16px;
        }
        .servers-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 16px;
          margin-top: 16px;
        }
        .server-card {
          background: #181d2b;
          border: 1px solid #272f44;
          border-radius: 12px;
          padding: 18px;
        }
        .server-card h3 {
          margin: 0 0 8px;
          color: #60a5fa;
        }
        .server-card p {
          margin: 0;
          color: #d1d5db;
        }
        .actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 22px;
        }
        .btn {
          display: inline-block;
          padding: 11px 18px;
          border-radius: 10px;
          border: 1px solid #323b52;
          background: #1b2130;
          color: #fff;
          text-decoration: none;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
        }
        .btn.google {
          background: #ffffff;
          color: #111827;
          border-color: #ffffff;
        }
        .btn.primary {
          background: #2563eb;
          border-color: #2563eb;
        }
        .admin-panel {
          border-color: #eab308;
        }
        .badge-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 10px;
        }
        .badge {
          font-size: 12px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          background: #374151;
          color: #f9fafb;
        }
        .badge.admin {
          background: #eab308;
          color: #111827;
        }
        .muted {
          color: #9ca3af;
          font-size: 14px;
        }
        .alert.success {
          background: rgba(34, 197, 94, 0.15);
          border: 1px solid rgba(34, 197, 94, 0.45);
          color: #86efac;
          padding: 12px 14px;
          border-radius: 10px;
          margin-bottom: 16px;
        }
        .admin-form {
          display: grid;
          gap: 14px;
          margin-top: 14px;
        }
        .admin-form label {
          display: grid;
          gap: 6px;
          font-size: 14px;
          font-weight: 600;
        }
        .admin-form input,
        .admin-form textarea {
          width: 100%;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid #323b52;
          background: #0d1017;
          color: #fff;
          font-family: inherit;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <header>
          <div class="brand">
            <h1>${escapeHtml(cfg.siteName)}</h1>
            <p>${escapeHtml(cfg.subtitle)}</p>
          </div>
          <div class="auth-box">
            ${
              user
                ? `
                  <div class="user-chip">
                    ${user.picture ? `<img src="${escapeHtml(user.picture)}" alt="Avatar" />` : ''}
                    <span>${escapeHtml(user.name || user.email)}</span>
                    <span class="badge ${admin ? 'admin' : ''}">${admin ? 'ADMIN' : 'UŻYTKOWNIK'}</span>
                  </div>
                  <form action="/logout" method="POST" style="margin:0;">
                    <button type="submit" class="btn">Wyloguj</button>
                  </form>
                `
                : `<a href="/auth/google" class="btn google">Zaloguj przez Google</a>`
            }
          </div>
        </header>

        <section class="panel">
          <div class="announcement">
            <strong>Ogłoszenie:</strong> ${escapeHtml(cfg.announcement)}
          </div>
          <h2>Serwery i aktywność</h2>
          <div class="servers-grid">
            ${serversHtml}
          </div>
          <div class="actions">
            <a href="${escapeHtml(cfg.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="btn primary">Strona VEXON</a>
            <a href="${escapeHtml(cfg.applyUrl)}" target="_blank" rel="noopener noreferrer" class="btn">Formularz rekrutacji</a>
          </div>
        </section>

        ${adminPanelHtml}
      </div>
    </body>
    </html>
  `);
});

app.get('/auth/google', (req, res) => {
  if (!GOOGLE_CLIENT_SECRET) {
    return res.status(500).send('Skonfiguruj GOOGLE_CLIENT_SECRET w zmiennych środowiskowych lub pliku .env.');
  }

  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state;

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account'
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

app.get('/auth/google/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.status(400).send(`Błąd logowania Google: ${escapeHtml(error)}`);
    }

    if (!code || !state || state !== req.session.oauthState) {
      return res.status(400).send('Nieprawidłowy parametr state podczas logowania OAuth.');
    }

    delete req.session.oauthState;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code'
      })
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error('Błąd wymiany kodu OAuth:', tokenData);
      return res.status(500).send('Nie udało się uzyskać tokena z Google.');
    }

    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });

    const profile = await userRes.json();
    if (!userRes.ok || !profile.sub) {
      console.error('Błąd pobierania profilu Google:', profile);
      return res.status(500).send('Nie udało się pobrać danych użytkownika z Google.');
    }

    req.session.user = {
      id: profile.sub,
      email: profile.email,
      name: profile.name,
      picture: profile.picture
    };

    res.redirect('/');
  } catch (err) {
    console.error('Błąd w /auth/google/callback:', err);
    res.status(500).send('Wystąpił błąd serwera podczas logowania.');
  }
});

app.post('/admin/save', (req, res) => {
  if (!isAdminUser(req.session.user)) {
    return res.status(403).send('Brak uprawnień administratora. Dostęp ma wyłącznie konto wojcikpiotrek399@gmail.com.');
  }

  const updated = {
    siteName: String(req.body.siteName || 'VEXON').trim(),
    subtitle: String(req.body.subtitle || '').trim(),
    announcement: String(req.body.announcement || '').trim(),
    websiteUrl: String(req.body.websiteUrl || 'https://vexonsmp.netlify.app').trim(),
    applyUrl: String(req.body.applyUrl || 'https://tally.so/r/rDlL9N').trim(),
    servers: [
      {
        name: String(req.body.server1Name || 'ANARCHIA.GG').trim(),
        description: String(req.body.server1Desc || '').trim()
      },
      {
        name: String(req.body.server2Name || 'BANAN SMP').trim(),
        description: String(req.body.server2Desc || '').trim()
      }
    ]
  };

  saveConfig(updated);
  res.redirect('/?saved=1');
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

app.listen(PORT, () => {
  console.log(`Serwer VEXON działa na http://localhost:${PORT}`);
  console.log(`Administrator: ${ADMIN_EMAIL}`);
});
  
