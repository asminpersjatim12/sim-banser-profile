import { escapeHtml, readSession } from "./auth.js";

const styles = `
  :root{--navy:#173a2c;--navy2:#245c3e;--red:#a71f2b;--gold:#f2cd62;--cream:#f6f8f7;--ink:#1d2a38;--muted:#667079;--line:#e2e8e4;--green:#176b45}
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;min-height:100dvh;display:flex;overflow-x:hidden;font-family:"Plus Jakarta Sans",var(--bs-body-font-family),Arial,sans-serif;font-size:.9rem;line-height:1.6;color:var(--ink);background:var(--cream)}
  aside{position:sticky;top:0;width:260px;flex:0 0 260px;height:100vh;padding:1.5rem 1.25rem;background:#fff;color:var(--navy);border-right:1px solid var(--line)}
  .brand{display:flex;align-items:center;gap:.75rem;margin-bottom:2rem;color:var(--navy);font-weight:800}
  .brand-mark{width:42px;height:42px;display:grid;place-items:center;overflow:hidden;padding:2px;border:1px solid #f2cd62;border-radius:11px;background:#fff;flex:none}
  .brand-mark img{display:block;width:100%;height:100%;border-radius:8px;object-fit:contain}
  nav a{display:block;margin:.35rem 0;padding:.7rem .8rem;border-radius:.7rem;color:#667079;text-decoration:none;font-size:.82rem;font-weight:700;transition:background .18s ease,color .18s ease}
  nav a:hover{background:#f1f7f3;color:var(--green)}
  nav a.active{background:#e8f4ed;color:var(--green)}
  .logout{position:absolute;left:1.25rem;right:1.25rem;bottom:1.25rem;display:block;padding:.75rem;border:1px solid #cfe0d5;border-radius:.65rem;color:var(--green);text-align:center;text-decoration:none;font-size:.82rem;font-weight:800}
  main{width:calc(100% - 260px);min-width:0;min-height:100vh;overflow-x:hidden}header{min-height:68px;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:0 clamp(1rem,3vw,2.25rem);border-bottom:1px solid var(--line);background:rgba(255,255,255,.92);box-shadow:0 2px 14px rgba(23,58,44,.04)}
  .header-context{min-width:0}.header-context strong{color:var(--navy);font-size:.95rem;font-weight:700}.header-user{display:flex;align-items:center;gap:.6rem;padding:.35rem .7rem .35rem .4rem;border:1px solid var(--line);border-radius:999px;color:var(--muted);background:#fff;white-space:nowrap}.header-user small,.header-user strong{display:block}.header-user small{font-size:.62rem;line-height:1.2}.header-user strong{color:var(--navy);font-size:.72rem;font-weight:700}.user-dot{display:grid;width:1.9rem;height:1.9rem;place-items:center;border-radius:50%;background:#e8f4ed;color:var(--green);font-size:.7rem;font-weight:800}.content{width:100%;max-width:1480px;margin:0 auto;padding:clamp(1.25rem,3vw,2.25rem)}
  .eyebrow{margin:0 0 .35rem;color:var(--red);font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
  h1{margin:0;font-family:"Plus Jakarta Sans",var(--bs-body-font-family),sans-serif;font-size:clamp(1.7rem,3vw,2.45rem);font-weight:800;letter-spacing:-.045em}h2{margin:0 0 1rem;color:var(--navy);font-family:"Plus Jakarta Sans",var(--bs-body-font-family),sans-serif;font-size:1.35rem;font-weight:800;letter-spacing:-.035em}
  .page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:1rem;margin-bottom:1.5rem}
  .panel,.stat-card{padding:1.15rem;border:1px solid var(--line);border-radius:1rem;background:#fff;box-shadow:0 .5rem 1.5rem rgba(23,58,44,.05)}
  .panel{margin-top:1.25rem;overflow-x:auto}.panel:first-of-type{margin-top:0}
  .stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.85rem;margin-bottom:1.25rem}
  .stat-card{display:flex;align-items:center;gap:.8rem}.stat-icon{display:grid;width:2.35rem;height:2.35rem;flex:none;place-items:center;border-radius:.75rem;background:#e8f4ed;color:var(--green);font-size:.82rem;font-weight:800}.stat-label{color:var(--muted);font-size:.72rem}.stat-value{display:block;margin-top:.15rem;color:var(--navy);font-size:1.55rem;font-weight:800;letter-spacing:-.04em}
  .module-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
  .module-card{display:flex;min-height:132px;flex-direction:column;justify-content:space-between;padding:1.1rem;border:1px solid var(--line);border-radius:1rem;background:#fff;text-decoration:none;color:inherit}
  .module-card:hover{border-color:var(--gold);box-shadow:0 10px 24px rgba(17,31,53,.08)}
  .module-card h2{margin:0 0 .35rem;font-size:1.12rem}.module-card p{margin:0;color:var(--muted);font-size:.8rem;line-height:1.55}
  .module-link{margin-top:1rem;color:var(--red);font-size:.82rem;font-weight:900}
  .form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
  .field{display:flex;min-width:0;flex-direction:column;gap:.4rem}.field.full{grid-column:1/-1}
  label{font-size:.82rem;font-weight:800;color:var(--navy)}
  input,select,textarea{width:100%;min-height:46px;padding:.75rem .85rem;border:1px solid #d4dfd8;border-radius:.65rem;background:#fff;color:var(--ink);font:inherit;transition:border-color .18s ease,box-shadow .18s ease}
  textarea{min-height:120px;resize:vertical}
  input:focus,select:focus,textarea:focus{outline:0;border-color:var(--green);box-shadow:0 0 0 .22rem rgba(23,107,69,.13)}
  .hint,.muted{color:var(--muted);font-size:.78rem;line-height:1.5}
  .button{display:inline-flex;min-height:44px;align-items:center;justify-content:center;padding:.75rem 1rem;border:0;border-radius:.65rem;background:var(--green);color:#fff;font:inherit;font-size:.85rem;font-weight:900;text-decoration:none;cursor:pointer;box-shadow:0 .35rem .8rem rgba(23,107,69,.16);transition:background .18s ease,transform .18s ease}
  .button:hover{background:var(--navy2);color:#fff;transform:translateY(-1px)}.actions{display:flex;align-items:center;gap:.75rem;margin-top:1rem}
  .notice{margin:0 0 1rem;padding:.85rem 1rem;border-radius:.65rem;font-size:.88rem;line-height:1.5}
  .notice.error{border:1px solid #e6b9b9;background:#fff1f1;color:#7e2020}.notice.success{border:1px solid #b8d7c8;background:#edf7f1;color:#175d3c}
  table{width:100%;border-collapse:collapse;font-size:.85rem}th,td{padding:.75rem;text-align:left;vertical-align:top;border-bottom:1px solid #eee9df}th{color:var(--navy);font-size:.75rem;white-space:nowrap}td{color:#34404d}
  .empty{padding:1.25rem;border:1px dashed #d6d1c5;border-radius:.7rem;color:var(--muted);font-size:.88rem;line-height:1.5}
  .badge{display:inline-block;padding:.32rem .5rem;border-radius:999px;background:#fbf2d8;color:#76570d;font-size:.7rem;font-weight:900;text-transform:capitalize}
  .training-create{margin:0 0 1.5rem;padding:1rem 1.25rem}
  .training-create[open] summary{margin-bottom:1.25rem}
  .training-list>h2{margin-bottom:1rem}
  .training-cards{display:grid;gap:1rem}
  .training-card{margin:0}
  .training-card-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem}
  .training-card-heading h2{margin:0}
  .training-card-heading .eyebrow{margin-bottom:.4rem}
  .training-meta{margin:.75rem 0;color:var(--muted);font-size:.85rem}
  .screening-counts{display:flex;flex-wrap:wrap;gap:.5rem;margin:.75rem 0 1rem}
  .screening-counts span{padding:.35rem .6rem;border-radius:999px;background:#f6f3eb;color:#34404d;font-size:.75rem;font-weight:800}
  .participant-roster{padding-top:.85rem;border-top:1px solid var(--line)}
  .participant-roster summary{cursor:pointer}
  .participant-roster[open] summary{margin-bottom:.85rem}
  .table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
  .screening-form{display:flex;min-width:260px;gap:.5rem}
  .screening-form .button{padding:.65rem .75rem}
  .button-outline{border:1px solid var(--line);background:#fff;color:var(--navy)}
  .button-outline:hover{background:#f6f3eb}
  details summary{color:var(--red);cursor:pointer;font-weight:800}
  .training-create summary,.participant-roster summary{color:var(--navy);font-weight:900}
  pre{max-width:440px;white-space:pre-wrap;font:inherit;font-size:.8rem}
  @keyframes admin-rise-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
  .content>.page-heading{animation:admin-rise-in .45s ease both}
  .stat-card,.module-card,.panel{animation:admin-rise-in .5s ease both}
  .stats .stat-card:nth-child(2){animation-delay:.06s}.stats .stat-card:nth-child(3){animation-delay:.12s}.stats .stat-card:nth-child(4){animation-delay:.18s}
  .module-grid .module-card:nth-child(2){animation-delay:.08s}.module-grid .module-card:nth-child(3){animation-delay:.16s}.module-grid .module-card:nth-child(4){animation-delay:.24s}
  .module-card{transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}
  .module-card:hover{transform:translateY(-3px);box-shadow:0 1rem 2rem rgba(23,58,44,.1)}
  @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
  @media(max-width:1000px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:900px){body{display:block}aside{position:relative;width:100%;height:auto}main{width:100%;min-height:0}aside nav{display:flex;flex-wrap:wrap;gap:.35rem}aside nav a{margin:0}.logout{position:static;margin-top:1.25rem}header{padding:0 1.25rem}.content{padding:1.25rem}}
  @media(max-width:620px){aside{padding:1rem}aside nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.35rem}aside nav a{display:flex;min-height:44px;align-items:center;margin:0;padding:.6rem .65rem;font-size:.78rem;line-height:1.2}.logout{min-height:44px;margin-top:.75rem;padding:.7rem}.page-heading{align-items:flex-start;flex-direction:column}.module-grid,.form-grid{grid-template-columns:1fr}.field.full{grid-column:auto}.content{padding:1rem}.stats{gap:.65rem}.stat-card{padding:1rem}.stat-value{font-size:1.6rem}header{min-height:68px}.header-kicker{display:none}.header-context strong{max-width:55%}.header-user strong{max-width:none}header span{text-align:right}.training-card-heading{flex-direction:column}.training-card-heading .button{width:100%}}
`;

export async function requireAdmin(request, env) {
  if (!env.DB) {
    return { response: new Response("Konfigurasi Cloudflare belum lengkap.", { status: 500 }) };
  }
  const session = await readSession(request, env);
  if (!session) {
    return { response: Response.redirect(new URL("/login", request.url), 302) };
  }
  const pathname = new URL(request.url).pathname;
  const dantonAllowedPath = pathname === "/admin/attendance" || pathname === "/admin/attendance/scan" || pathname === "/admin/attendance/session" || pathname === "/admin/danton";
  if (session.role === "danton" && !dantonAllowedPath) {
    return { response: Response.redirect(new URL("/admin/attendance", request.url), 302) };
  }
  return { session };
}

export function adminPage(username, active, title, content, role = "admin") {
  const links = role === "danton" ? [
    ["/admin/attendance", "Kamera Presensi", "attendance"],
    ["/admin/danton", "Menu Danton", "danton"],
  ] : [
    ["/dashboard", "Ringkasan", "dashboard"],
    ["/admin/members", "Database Anggota", "members"],
    ["/admin/trainings", "Kegiatan Diklat", "trainings"],
    ["/admin/skolat", "Surat Tugas SKOLAT", "skolat"],
    ["/admin/attendance", "Presensi", "attendance"],
    ["/admin/danton", "Menu Danton", "danton"],
  ];
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="icon" type="image/png" href="/assets/banser-logo.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <title>${escapeHtml(title)} | SIM BANSER JATIM</title>
  <style>${styles}</style>
</head>
<body>
  <aside class="admin-sidebar">
    <div class="brand"><span class="brand-mark"><img src="/assets/banser-logo.png" alt=""></span><span>SIM BANSER JATIM</span></div>
    <nav class="nav flex-column" aria-label="Menu admin">
      ${links.map(([href, label, key]) => `<a${active === key ? ' class="active" aria-current="page"' : ""} href="${href}">${label}</a>`).join("")}
      <a href="/#program">Katalog Publik</a>
    </nav>
    <a class="logout" href="/logout">Keluar</a>
  </aside>
  <main class="admin-main">
    <header class="navbar bg-white">
      <div class="header-context"><strong>${escapeHtml(title)}</strong></div>
      <div class="header-user"><span class="user-dot" aria-hidden="true">${role === "danton" ? "D" : "A"}</span><span><small>${role === "danton" ? "Danton" : "Admin"}</small><strong>${escapeHtml(username)}</strong></span></div>
    </header>
    <div class="content container-fluid">${content}</div>
  </main>
</body>
</html>`;
}

export function htmlResponse(html, status = 200) {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html;charset=UTF-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

export function redirectAfterPost(request, path) {
  return Response.redirect(new URL(path, request.url), 303);
}

export function messageFromQuery(url) {
  const error = url.searchParams.get("error");
  if (!error) return "";
  return `<div class="notice error" role="alert">${escapeHtml(error)}</div>`;
}

export function escape(value) {
  return escapeHtml(value ?? "");
}

export function validateDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
