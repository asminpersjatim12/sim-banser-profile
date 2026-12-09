import { escapeHtml, readSession, createSession } from "./lib/auth.js";

function page(error = "") {
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#173a2c">
  <title>Login Admin | SIM BANSER JATIM</title>
  <link rel="icon" type="image/png" href="/assets/banser-logo.png">
  <link
    href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
    rel="stylesheet"
    integrity="sha384-QWTKZyjpPEjISv5WaRU9OFeRpok6YctnYmDr5pNlyT2bRjXh0JMhjY6hW+ALEwIH"
    crossorigin="anonymous">
  <style>
    :root {
      --navy: #173a2c;
      --navy-light: #245c3e;
      --green: #176b45;
      --red: #a71f2b;
      --gold: #f2cd62;
      --paper: #fffefa;
      --ink: #1d2a38;
      --muted: #667079;
      --line: #e7dfcf;
    }

    * { box-sizing: border-box; }

    body {
      min-height: 100vh;
      min-height: 100dvh;
      color: var(--ink);
      background: var(--paper);
      font-family: var(--bs-body-font-family, Arial), system-ui, sans-serif;
    }

    .brand-panel {
      position: relative;
      min-height: 100vh;
      min-height: 100dvh;
      overflow: hidden;
      color: #fff;
      background:
        radial-gradient(ellipse at 12% 100%, rgba(167, 31, 43, .72), transparent 48%),
        radial-gradient(ellipse at 88% 8%, rgba(53, 137, 91, .42), transparent 42%),
        linear-gradient(145deg, #123528 2%, #176b45 55%, #0c382c 100%);
    }

    .brand-panel::before {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
      background-size: 46px 46px;
      content: "";
      mask-image: linear-gradient(135deg, #000 0%, transparent 85%);
      pointer-events: none;
    }

    .brand-panel::after {
      position: absolute;
      right: -14rem;
      bottom: -19rem;
      width: 42rem;
      height: 42rem;
      border: 1px solid rgba(242, 205, 98, .16);
      border-radius: 50%;
      box-shadow: 0 0 0 3rem rgba(242, 205, 98, .035), 0 0 0 7rem rgba(242, 205, 98, .025);
      content: "";
      pointer-events: none;
    }

    .brand-inner {
      position: relative;
      z-index: 1;
      display: flex;
      width: 100%;
      max-width: 850px;
      min-height: 100vh;
      min-height: 100dvh;
      flex-direction: column;
      justify-content: space-between;
      margin: 0 auto;
      padding: clamp(2.5rem, 5vw, 5rem);
    }

    .brand-lockup {
      display: flex;
      align-items: center;
      gap: .9rem;
    }

    .brand-mark {
      display: grid;
      width: 50px;
      height: 50px;
      place-items: center;
      border: 1px solid rgba(242, 205, 98, .75);
      border-radius: 13px;
      overflow: hidden;
      padding: 2px;
      background: #fff;
    }

    .brand-mark img {
      display: block;
      width: 100%;
      height: 100%;
      border-radius: 9px;
      object-fit: contain;
    }

    .brand-name {
      display: grid;
      gap: .15rem;
      font-size: .73rem;
      font-weight: 800;
      letter-spacing: .14em;
      line-height: 1.35;
      text-transform: uppercase;
    }

    .brand-name span:last-child {
      color: rgba(255, 255, 255, .62);
      font-size: .62rem;
      letter-spacing: .2em;
    }

    .brand-copy { max-width: 680px; padding: 3rem 0; }

    .brand-eyebrow,
    .form-eyebrow {
      color: var(--gold);
      font-size: .7rem;
      font-weight: 900;
      letter-spacing: .19em;
      text-transform: uppercase;
    }

    .brand-copy h1 {
      max-width: 620px;
      margin: 1rem 0 1.15rem;
      font-family: Georgia, "Times New Roman", serif;
      font-size: clamp(3rem, 5.3vw, 5.25rem);
      font-weight: 700;
      letter-spacing: -.045em;
      line-height: .98;
    }

    .brand-copy > p {
      max-width: 510px;
      margin: 0;
      color: rgba(255, 255, 255, .76);
      font-size: clamp(1rem, 1.3vw, 1.12rem);
      line-height: 1.8;
    }

    .program-list {
      display: flex;
      flex-wrap: wrap;
      gap: .55rem;
      margin-top: 2rem;
    }

    .program-pill {
      padding: .55rem .8rem;
      border: 1px solid rgba(255, 255, 255, .17);
      border-radius: 999px;
      color: rgba(255, 255, 255, .88);
      background: rgba(255, 255, 255, .07);
      font-size: .73rem;
      font-weight: 700;
      letter-spacing: .04em;
    }

    .brand-footer {
      display: flex;
      align-items: center;
      gap: .6rem;
      color: rgba(255, 255, 255, .58);
      font-size: .76rem;
    }

    .brand-footer span:first-child {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--gold);
      box-shadow: 0 0 0 4px rgba(242, 205, 98, .16);
    }

    .form-panel {
      display: flex;
      min-height: 100vh;
      min-height: 100dvh;
      flex-direction: column;
      justify-content: space-between;
      padding: clamp(1.5rem, 3.2vw, 3rem);
      background:
        radial-gradient(ellipse at 100% 0%, rgba(242, 205, 98, .18), transparent 30%),
        var(--paper);
    }

    .form-top {
      display: flex;
      justify-content: flex-end;
    }

    .access-badge {
      display: inline-flex;
      align-items: center;
      gap: .5rem;
      padding: .55rem .8rem;
      border: 1px solid var(--line);
      border-radius: 999px;
      color: var(--navy);
      background: rgba(255, 255, 255, .86);
      font-size: .7rem;
      font-weight: 800;
    }

    .access-badge svg {
      width: 15px;
      height: 15px;
      color: var(--red);
    }

    .login-card {
      width: min(100%, 440px);
      margin: auto;
      padding: clamp(1.5rem, 3.4vw, 2.6rem);
      border: 1px solid rgba(231, 223, 207, .92);
      border-radius: 24px;
      background: rgba(255, 255, 255, .94);
      box-shadow: 0 24px 70px rgba(23, 58, 44, .12);
    }

    .mobile-brand {
      display: inline-flex;
      align-items: center;
      gap: .7rem;
      margin-bottom: 2rem;
    }

    .mobile-brand .brand-mark {
      width: 42px;
      height: 42px;
      border-color: #d7e6da;
    }

    .mobile-brand .brand-name { color: var(--navy); }
    .mobile-brand .brand-name span:last-child { color: var(--muted); }
    .form-eyebrow { color: var(--red); }

    .login-card h2 {
      margin: .55rem 0 .65rem;
      color: var(--navy);
      font-family: Georgia, "Times New Roman", serif;
      font-size: clamp(2rem, 3vw, 2.55rem);
      font-weight: 700;
      letter-spacing: -.035em;
    }

    .form-intro {
      margin: 0 0 1.8rem;
      color: var(--muted);
      font-size: .92rem;
      line-height: 1.7;
    }

    .form-label {
      margin-bottom: .5rem;
      color: #254637;
      font-size: .82rem;
      font-weight: 800;
    }

    .form-control {
      min-height: 54px;
      border-color: #d8e2d9;
      border-radius: 12px;
      color: var(--ink);
      background-color: #fff;
      font-size: .95rem;
    }

    .form-control:focus {
      border-color: var(--green);
      box-shadow: 0 0 0 .22rem rgba(23, 107, 69, .14);
    }

    .btn-login {
      min-height: 54px;
      margin-top: .35rem;
      border: 0;
      border-radius: 12px;
      color: #fff;
      background: linear-gradient(110deg, var(--green), #245c3e);
      box-shadow: 0 9px 20px rgba(23, 107, 69, .2);
      font-size: .95rem;
      font-weight: 800;
      transition: transform .18s ease, box-shadow .18s ease, background .18s ease;
    }

    .btn-login:hover,
    .btn-login:focus-visible {
      color: #fff;
      background: linear-gradient(110deg, #145638, #1b7048);
      box-shadow: 0 12px 24px rgba(23, 107, 69, .26);
      transform: translateY(-1px);
    }

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: .45rem;
      margin-top: 1.35rem;
      color: #53635b;
      font-size: .84rem;
      font-weight: 700;
      text-decoration: none;
      transition: color .18s ease;
    }

    .back-link:hover { color: var(--red); }

    .form-footer {
      padding-top: 1rem;
      color: #8a8f99;
      font-size: .72rem;
      text-align: center;
    }

    /* Keep the administrator entry point focused on a centered Bootstrap card. */
    body { background: #f8f9fa; }
    .brand-panel { display: none !important; }
    .form-panel {
      position: relative;
      flex: 0 0 100%;
      max-width: 100%;
      min-height: 100vh;
      min-height: 100dvh;
      align-items: center;
      justify-content: center;
      padding: 2rem 1rem 4rem;
      background:
        radial-gradient(circle at 50% 0%, rgba(242, 205, 98, .16), transparent 30rem),
        #f8f9fa;
    }
    .form-top { display: none; }
    .login-card {
      margin: 0 auto;
      border: 0;
      box-shadow: 0 .75rem 2rem rgba(23, 58, 44, .12);
    }
    .mobile-brand {
      display: flex !important;
      justify-content: center;
    }
    .form-footer {
      position: absolute;
      right: 1rem;
      bottom: 1rem;
      left: 1rem;
    }

    @media (max-width: 991.98px) {
      .form-panel { min-height: 100vh; min-height: 100dvh; padding: 1.2rem; }
      .form-top { display: none; }
      .login-card { margin: auto; }
      .form-footer { padding-top: 1.25rem; }
    }

    @media (max-width: 575.98px) {
      .login-card {
        padding: 1.5rem;
        border-radius: 20px;
      }

      .login-card h2 { font-size: 2rem; }
      .mobile-brand { max-width: 100%; gap: .55rem; }
      .mobile-brand .brand-mark {
        width: 38px;
        height: 38px;
        flex: 0 0 38px;
      }
      .mobile-brand .brand-name {
        min-width: 0;
        flex: 1;
        font-size: .62rem;
        letter-spacing: .1em;
        overflow-wrap: anywhere;
      }
      .mobile-brand .brand-name span:last-child {
        font-size: .56rem;
        letter-spacing: .14em;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        scroll-behavior: auto !important;
        transition-duration: .01ms !important;
      }
    }
  </style>
</head>
<body>
  <div class="container-fluid px-0">
    <div class="row g-0 min-vh-100">
      <aside class="col-lg-7 d-none d-lg-flex brand-panel" aria-label="Informasi Satkorwil Banser Jawa Timur">
        <div class="brand-inner">
          <div class="brand-lockup">
            <span class="brand-mark"><img src="/assets/banser-logo.png" alt=""></span>
            <span class="brand-name">
              <span>Satkorwil Banser</span>
              <span>Jawa Timur</span>
            </span>
          </div>

          <div class="brand-copy">
            <p class="brand-eyebrow mb-0">Sistem Informasi Kaderisasi</p>
            <h1>Area<br>Administrasi</h1>
            <p>Kelola informasi kaderisasi wilayah dalam satu ruang kerja yang aman, terarah, dan terpisah dari profil publik.</p>
            <div class="program-list" aria-label="Program kaderisasi wilayah">
              <span class="program-pill">SUSBALAN</span>
              <span class="program-pill">SUSPELAT I</span>
              <span class="program-pill">DIKLATSUS</span>
            </div>
          </div>

          <div class="brand-footer">
            <span aria-hidden="true"></span>
            <span>Satkorwil Banser Jawa Timur</span>
          </div>
        </div>
      </aside>

      <main class="col-lg-5 form-panel">
        <div class="form-top">
          <span class="access-badge">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="4" y="10" width="16" height="11" rx="2.5" stroke="currentColor" stroke-width="1.8"/>
              <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
            Akses khusus administrator
          </span>
        </div>

        <section class="login-card" aria-labelledby="login-title">
          <div class="mobile-brand">
            <span class="brand-mark"><img src="/assets/banser-logo.png" alt=""></span>
            <span class="brand-name">
              <span>Satkorwil Banser</span>
              <span>Jawa Timur</span>
            </span>
          </div>

          <p class="form-eyebrow mb-0">Area Administrasi</p>
          <h2 id="login-title">Selamat datang</h2>
          <p class="form-intro">Masuk dengan akun administrator untuk melanjutkan ke dashboard kaderisasi wilayah.</p>

          ${error ? `<div class="alert alert-danger py-3 mb-4" role="alert">${escapeHtml(error)}</div>` : ""}

          <form method="post" action="/login">
            <div class="mb-3">
              <label class="form-label" for="username">Username</label>
              <input
                class="form-control form-control-lg"
                id="username"
                name="username"
                required
                autocomplete="username"
                autofocus>
            </div>

            <div class="mb-4">
              <label class="form-label" for="password">Password</label>
              <input
                class="form-control form-control-lg"
                id="password"
                name="password"
                type="password"
                required
                autocomplete="current-password">
            </div>

            <button class="btn btn-login w-100" type="submit">Masuk ke Dashboard</button>
          </form>

          <a class="back-link" href="/">
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" aria-hidden="true">
              <path d="M12.5 4.5 7 10l5.5 5.5M7.5 10H17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Kembali ke profil publik
          </a>
        </section>

        <footer class="form-footer">© Satkorwil Banser Jawa Timur</footer>
      </main>
    </div>
  </div>
</body>
</html>`;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!env.DB) {
    return new Response("Konfigurasi Cloudflare belum lengkap.", { status: 500 });
  }

  const existingSession = await readSession(request, env);
  if (existingSession) {
    return Response.redirect(new URL("/dashboard", request.url), 302);
  }

  if (request.method === "GET") {
    const user = await env.DB.prepare("SELECT id FROM users LIMIT 1").first();
    if (!user) return Response.redirect(new URL("/setup", request.url), 302);
    return new Response(page(), {
      headers: {
        "Content-Type": "text/html;charset=UTF-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  }

  if (request.method !== "POST") {
    return new Response("Metode tidak diizinkan.", { status: 405 });
  }

  const form = await request.formData();
  const username = String(form.get("username") || "").trim();
  const password = String(form.get("password") || "");
  const user = await env.DB.prepare(
    "SELECT username, password_salt, password_hash FROM users WHERE username = ?"
  ).bind(username).first();

  if (!user) {
    return new Response(page("Username atau password tidak valid."), { status: 401, headers: { "Content-Type": "text/html;charset=UTF-8" } });
  }

  const { verifyPassword } = await import("./lib/auth.js");
  if (!(await verifyPassword(password, user.password_salt, user.password_hash))) {
    return new Response(page("Username atau password tidak valid."), { status: 401, headers: { "Content-Type": "text/html;charset=UTF-8" } });
  }

  const session = await createSession(user.username, env);
  const secure = new URL(request.url).protocol === "https:";
  return new Response(null, {
    status: 302,
    headers: {
      Location: "/dashboard",
      "Set-Cookie": `banser_session=${encodeURIComponent(session)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secure ? "; Secure" : ""}`,
    },
  });
}
