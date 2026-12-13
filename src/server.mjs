#!/usr/bin/env node
/**
 * server.mjs — AgencyForge ID (Clean Light SaaS Agency & Local SEO Workspace)
 * Localhost-only server at http://127.0.0.1:4830 — zero dependencies, zero paid API keys.
 */

import http from 'node:http';
import { auditWebsite } from './lib/site-auditor.mjs';
import { buildAgencyPromptPack, buildClientProposalHtml } from './lib/agency-prompts.mjs';

const PORT = Number(process.env.AGENCYFORGE_PORT || 4830);
let LAST_AUDIT = null;
let LAST_META = { businessName: 'Bagus Sedana Studio', city: 'Bali', niche: 'Web & AI Agency' };

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 60_000) { reject(new Error('Terlalu besar')); req.destroy(); } });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('JSON invalid')); } });
    req.on('error', reject);
  });
}

const INDEX_HTML = `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>AgencyForge ID — Live SEO Audit &amp; Client Proposal Studio</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root {
    --canvas: #F7F8FA; --surface: #FFFFFF; --ink: #111214; --ink-soft: #27272A;
    --muted: #71717A; --subtle: #A1A1AA; --line: #ECEEF2; --line-strong: #E2E5EC;
    --rose: #F43F5E; --violet: #7C3AED; --blue: #2563EB; --green: #10B981;
    --green-bg: #ECFDF5; --red: #EF4444; --red-bg: #FEF2F2;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { overflow-x: clip; }
  body { min-height: 100vh; background: var(--canvas); color: var(--ink); font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; font-size: 14px; -webkit-font-smoothing: antialiased; }
  .app { display: grid; grid-template-columns: 228px minmax(0, 1fr); min-height: 100vh; align-items: start; }
  @media (max-width: 1160px) { .app { grid-template-columns: 200px minmax(0, 1fr); } }
  @media (max-width: 860px) { .app { grid-template-columns: minmax(0, 1fr); } .sidebar { display: none; } }

  .sidebar { background: var(--surface); border-right: 1px solid var(--line); padding: 20px 14px 16px; display: flex; flex-direction: column; justify-content: space-between; position: sticky; top: 0; height: 100vh; overflow-y: auto; }
  .brand { display: flex; align-items: center; gap: 11px; padding: 4px 10px 22px; }
  .brand-name { font-size: 18px; font-weight: 700; letter-spacing: -0.03em; }
  .nav { display: flex; flex-direction: column; gap: 4px; }
  .nav-item { display: flex; align-items: center; gap: 11px; padding: 10px 13px; border-radius: 11px; border: none; background: transparent; color: #52525B; font-family: inherit; font-size: 13.5px; font-weight: 500; cursor: pointer; text-align: left; }
  .nav-item:hover { background: #F4F5F7; color: var(--ink); }
  .nav-item.active { background: var(--ink); color: #FFF; font-weight: 600; box-shadow: 0 6px 16px rgba(17,18,20,0.14); }
  .nav-item svg { width: 17px; height: 17px; flex-shrink: 0; }
  .nav-sep { height: 1px; background: var(--line); margin: 12px 10px; }

  .side-cta { background: var(--ink); color: #FFF; border-radius: 16px; padding: 17px 15px; display: flex; flex-direction: column; gap: 9px; }
  .side-cta h3 { font-size: 14.5px; font-weight: 600; }
  .side-cta p { font-size: 12px; line-height: 1.48; color: #A1A1AA; }
  .side-cta a, .side-cta button { margin-top: 3px; width: 100%; padding: 9px 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); background: #27272A; color: #FFF; font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer; text-align: center; text-decoration: none; display: block; }

  .shell { display: flex; flex-direction: column; min-width: 0; }
  .topbar { height: 66px; background: var(--surface); border-bottom: 1px solid var(--line); padding: 0 28px; display: flex; align-items: center; justify-content: space-between; gap: 16px; position: sticky; top: 0; z-index: 12; }
  .audit-form { display: flex; gap: 8px; flex: 1; max-width: 560px; }
  .audit-input { flex: 1; height: 39px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line-strong); background: #F9FAFB; font-family: inherit; font-size: 13.5px; color: var(--ink); }
  .audit-input:focus { outline: none; border-color: #94A3B8; background: #FFF; }
  .btn-solid { height: 39px; padding: 0 16px; border-radius: 10px; border: none; background: var(--ink); color: #FFF; font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }
  .btn-solid:disabled { opacity: 0.55; cursor: wait; }
  .btn-outline { height: 36px; padding: 0 13px; border-radius: 10px; border: 1px solid var(--line-strong); background: #FFF; color: var(--ink-soft); font-family: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; text-decoration: none; white-space: nowrap; }
  .btn-outline:hover { background: #F4F5F7; }
  .profile { display: flex; align-items: center; gap: 10px; }
  .avatar { width: 35px; height: 35px; border-radius: 99px; background: var(--ink); color: #FFF; font-size: 12.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; }

  .main { padding: 24px 28px 56px; max-width: 1300px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
  @media (max-width: 1160px) { .topbar { padding: 0 18px; } .main { padding: 20px 18px 56px; } }
  .hero-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px; }
  .hero-row h1 { font-size: 25px; font-weight: 700; letter-spacing: -0.025em; }
  .hero-sub { font-size: 13px; color: var(--muted); margin-top: 4px; }

  .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
  @media (max-width: 820px) { .kpi-grid { grid-template-columns: 1fr; } }
  .kpi-card { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 19px 21px; display: flex; flex-direction: column; gap: 12px; }
  .kpi-card.dark { background: var(--ink); border-color: var(--ink); color: #FFF; box-shadow: 0 14px 32px rgba(17,18,20,0.14); }
  .kpi-top { display: flex; justify-content: space-between; align-items: center; }
  .kpi-label { font-size: 13px; font-weight: 500; color: var(--muted); }
  .kpi-card.dark .kpi-label { color: #D4D4D8; }
  .kpi-icon { width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--line); background: #F9FAFB; display: flex; align-items: center; justify-content: center; color: var(--ink); }
  .kpi-card.dark .kpi-icon { background: #FFF; border-color: #FFF; }
  .kpi-val { font-size: 28px; font-weight: 700; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
  .kpi-sub { font-size: 12.5px; color: var(--muted); display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
  .kpi-card.dark .kpi-sub { color: #A1A1AA; }
  .ok { color: var(--green); font-weight: 600; } .bad { color: var(--red); font-weight: 600; }

  .mid-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 18px; }
  @media (max-width: 1080px) { .mid-grid { grid-template-columns: 1fr; } }
  .card { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 20px 22px; display: flex; flex-direction: column; gap: 15px; min-width: 0; }
  .card-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
  .card-title { font-size: 15.5px; font-weight: 600; }

  /* BAR BREAKDOWN */
  .bars { display: flex; flex-direction: column; gap: 14px; }
  .bar-row { display: flex; flex-direction: column; gap: 6px; }
  .bar-meta { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; }
  .bar-track { height: 10px; border-radius: 99px; background: #F1F5F9; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, #7C3AED, #2563EB); transition: width .3s ease; }

  /* PROMPT PACK LIST */
  .pack-list { display: flex; flex-direction: column; gap: 10px; }
  .pack-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; cursor: pointer; transition: background .12s; }
  .pack-row:hover { background: #F9FAFB; }
  .pack-title { font-size: 13.5px; font-weight: 600; color: var(--ink); }
  .pack-tag { font-size: 11.5px; color: var(--muted); margin-top: 2px; }

  /* TABLE */
  .table-wrap { width: 100%; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 12px; font-weight: 500; color: var(--muted); padding: 11px 12px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  td { padding: 12px; border-bottom: 1px solid var(--line); font-size: 13px; color: var(--ink-soft); vertical-align: top; }
  tr:last-child td { border-bottom: none; }
  .pill { display: inline-flex; padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
  .pill-ok { background: var(--green-bg); color: #059669; }
  .pill-fix { background: var(--red-bg); color: #DC2626; }

  /* MODAL */
  .modal-bg { position: fixed; inset: 0; background: rgba(17,18,20,0.42); backdrop-filter: blur(4px); display: none; align-items: center; justify-content: center; padding: 20px; z-index: 40; }
  .modal-bg.open { display: flex; }
  .modal { background: #FFF; border: 1px solid var(--line); border-radius: 18px; width: 100%; max-width: 720px; max-height: 88vh; overflow-y: auto; box-shadow: 0 24px 64px rgba(17,18,20,0.22); }
  .modal-head { padding: 18px 22px; border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; }
  .modal-close { width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--line); background: #FFF; cursor: pointer; font-size: 17px; }
  .modal-body { padding: 20px 22px; display: flex; flex-direction: column; gap: 14px; }
  .prompt-pre { background: #F9FAFB; border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; font-family: Consolas, monospace; font-size: 12.5px; line-height: 1.58; white-space: pre-wrap; max-height: 54vh; overflow-y: auto; }
  .toast { position: fixed; bottom: 24px; right: 24px; background: var(--ink); color: #FFF; font-size: 13px; font-weight: 600; padding: 11px 18px; border-radius: 12px; display: none; z-index: 60; }
</style></head>
<body>
<div class="app">
  <aside class="sidebar">
    <div>
      <div class="brand">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect x="2" y="2" width="24" height="24" rx="7" fill="#111214"/>
          <path d="M9 19l5-10 5 10M11.2 15.5h5.6" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span class="brand-name">AgencyForge</span>
      </div>
      <nav class="nav">
        <button class="nav-item active" onclick="window.scrollTo({top:0,behavior:'smooth'})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
          Audit Overview
        </button>
        <button class="nav-item" onclick="document.getElementById('packCard').scrollIntoView({behavior:'smooth'})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          5 Agency Prompts
        </button>
        <button class="nav-item" onclick="document.getElementById('checksCard').scrollIntoView({behavior:'smooth'})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          10 Poin Audit SEO
        </button>
        <div class="nav-sep"></div>
        <button class="nav-item" id="navPitchBtn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          Pitch WA Klien
        </button>
      </nav>
    </div>

    <div class="side-cta">
      <h3>Proposal Klien PDF</h3>
      <p>Export hasil audit live ini menjadi laporan PDF siap kirim ke prospek UMKM.</p>
      <a href="/api/proposal" target="_blank">Buka Proposal PDF</a>
    </div>
  </aside>

  <div class="shell">
    <header class="topbar">
      <form class="audit-form" id="auditForm">
        <input id="urlInput" class="audit-input" type="text" value="https://bagussedana.github.io" placeholder="Masukkan URL website prospek / UMKM (contoh: https://...)">
        <button class="btn-solid" id="auditBtn" type="submit">Audit Live</button>
      </form>
      <div class="profile">
        <div class="avatar">BS</div>
        <div>
          <div style="font-size:13px;font-weight:600;">Bagus Sedana</div>
          <div style="font-size:11.5px;color:var(--muted);">@bgsedana · AgencyForge</div>
        </div>
      </div>
    </header>

    <main class="main">
      <section class="hero-row">
        <div>
          <h1 id="heroTitle">Audit Live Website &amp; Local SEO</h1>
          <p class="hero-sub" id="heroSub">Memeriksa 10 faktor teknis, kecepatan, Schema Google Maps &amp; konversi WhatsApp...</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a class="btn-outline" href="/api/proposal" target="_blank">Export Proposal PDF</a>
          <button class="btn-solid" id="copyPitchTopBtn">Copy Pitch WA Klien</button>
        </div>
      </section>

      <section class="kpi-grid">
        <div class="kpi-card dark">
          <div class="kpi-top"><span class="kpi-label">Skor Audit Teknis &amp; SEO</span><div class="kpi-icon">✓</div></div>
          <div class="kpi-val" id="kpiScore">--/100</div>
          <div class="kpi-sub"><span class="ok" id="kpiGrade">--</span> <span id="kpiPassCount">0/10 lulus cek</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Kecepatan &amp; Ukuran HTML</span><div class="kpi-icon">⚡</div></div>
          <div class="kpi-val" id="kpiSpeed">-- ms</div>
          <div class="kpi-sub"><span class="ok" id="kpiSize">-- KB</span> <span>Respons live server</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Celah Perbaikan (Peluang Jasa)</span><div class="kpi-icon">!</div></div>
          <div class="kpi-val" id="kpiIssues">-- Item</div>
          <div class="kpi-sub"><span class="bad" id="kpiIssuesSub">Siap dijadikan bahan pitch klien</span></div>
        </div>
      </section>

      <section class="mid-grid">
        <div class="card">
          <div class="card-head"><h2 class="card-title">Breakdown 5 Pilar Kualitas Website</h2></div>
          <div class="bars" id="barsEl"></div>
        </div>
        <div class="card" id="packCard">
          <div class="card-head"><h2 class="card-title">5 Agency Mega-Prompts (Auto-Isi Hasil Audit)</h2></div>
          <div class="pack-list" id="packList"></div>
        </div>
      </section>

      <section class="card" id="checksCard">
        <div class="card-head"><h2 class="card-title">Detail 10 Poin Audit Website &amp; Local SEO</h2></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kode</th><th>Kategori</th><th>Pemeriksaan</th><th>Status</th><th>Temuan &amp; Rekomendasi Fix</th></tr></thead>
            <tbody id="checksBody"></tbody>
          </table>
        </div>
      </section>
    </main>
  </div>
</div>

<div class="modal-bg" id="promptModal">
  <div class="modal">
    <div class="modal-head"><h2 id="pmTitle">Agency Prompt</h2><button class="modal-close" id="pmClose">×</button></div>
    <div class="modal-body">
      <pre class="prompt-pre" id="pmPre"></pre>
      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button class="btn-outline" id="pmClose2">Tutup</button>
        <button class="btn-solid" id="pmCopy">Copy Prompt Ini</button>
      </div>
    </div>
  </div>
</div>
<div class="toast" id="toast"></div>

<script>
const $ = (id) => document.getElementById(id);
let CUR = null;
function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function toast(m) { const t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(window._t); window._t = setTimeout(() => t.style.display = 'none', 2800); }

function openPrompt(idx) {
  const p = CUR?.prompts?.[idx];
  if (!p) return;
  $('pmTitle').textContent = p.title;
  $('pmPre').textContent = p.prompt;
  $('pmCopy').onclick = () => navigator.clipboard.writeText(p.prompt).then(() => toast('Prompt disalin!'));
  $('promptModal').classList.add('open');
}
$('pmClose').onclick = () => $('promptModal').classList.remove('open');
$('pmClose2').onclick = () => $('promptModal').classList.remove('open');

function render(data) {
  CUR = data;
  const a = data.audit;
  $('heroTitle').textContent = 'Audit Live: ' + a.hostname;
  $('heroSub').textContent = a.url + ' · HTTP ' + a.httpStatus + ' · ' + a.h1Count + ' H1, ' + a.h2Count + ' H2, ' + a.imgCount + ' gambar';
  $('kpiScore').textContent = a.score + '/100';
  $('kpiGrade').textContent = a.grade;
  $('kpiPassCount').textContent = a.passedCount + '/' + a.totalChecks + ' lulus cek';
  $('kpiSpeed').textContent = a.responseMs + ' ms';
  $('kpiSize').textContent = a.htmlKb + ' KB HTML';
  $('kpiIssues').textContent = a.failedChecks.length + ' Temuan';
  $('kpiIssuesSub').textContent = a.failedChecks.length ? 'Bisa langsung jadi penawaran redesign/SEO!' : 'Struktur teknis sudah sangat rapi!';

  $('barsEl').innerHTML = a.breakdown.map(b =>
    '<div class="bar-row"><div class="bar-meta"><span>' + esc(b.category) + '</span><span>' + b.score + '%</span></div>' +
    '<div class="bar-track"><div class="bar-fill" style="width:' + Math.max(6, b.score) + '%"></div></div></div>'
  ).join('');

  $('packList').innerHTML = data.prompts.map((p, idx) =>
    '<div class="pack-row" data-p="' + idx + '"><div><div class="pack-title">' + esc(p.title) + '</div><div class="pack-tag">' + esc(p.tag) + '</div></div>' +
    '<button class="btn-outline" style="height:30px;font-size:12px;">Buka</button></div>'
  ).join('');
  document.querySelectorAll('[data-p]').forEach(el => el.addEventListener('click', () => openPrompt(Number(el.getAttribute('data-p')))));

  $('checksBody').innerHTML = a.checks.map(c =>
    '<tr><td><strong>' + esc(c.id) + '</strong></td><td>' + esc(c.category) + '</td><td><strong>' + esc(c.item) + '</strong></td>' +
    '<td><span class="pill ' + (c.pass ? 'pill-ok' : 'pill-fix') + '">' + (c.pass ? 'PASS' : 'PERLU FIX') + '</span></td>' +
    '<td>' + esc(c.detail) + (c.pass ? '' : '<div style="font-size:12px;color:var(--muted);margin-top:4px;">Fix: ' + esc(c.fix) + '</div>') + '</td></tr>'
  ).join('');
}

async function runAudit(url) {
  $('auditBtn').disabled = true;
  $('auditBtn').textContent = 'Mengaudit...';
  try {
    const res = await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Audit gagal');
    render(data);
    toast('Audit live selesai: ' + data.audit.score + '/100');
  } catch (err) {
    toast('Error: ' + err.message);
  } finally {
    $('auditBtn').disabled = false;
    $('auditBtn').textContent = 'Audit Live';
  }
}

$('auditForm').addEventListener('submit', (e) => { e.preventDefault(); runAudit($('urlInput').value); });
$('copyPitchTopBtn').addEventListener('click', () => openPrompt(4));
$('navPitchBtn').addEventListener('click', () => openPrompt(4));

runAudit('https://bagussedana.github.io');
</script>
</body></html>`;

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (req.method === 'GET' && urlObj.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(INDEX_HTML);
    return;
  }
  if (req.method === 'POST' && urlObj.pathname === '/api/audit') {
    try {
      const body = await readJsonBody(req);
      const audit = await auditWebsite(body.url);
      LAST_AUDIT = audit;
      LAST_META = {
        businessName: body.businessName || audit.hostname,
        city: body.city || 'Bali / Jakarta',
        niche: body.niche || 'Bisnis & Jasa Lokal',
      };
      const prompts = buildAgencyPromptPack(audit, LAST_META);
      sendJson(res, 200, { audit, prompts });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return;
  }
  if (req.method === 'GET' && urlObj.pathname === '/api/proposal') {
    if (!LAST_AUDIT) {
      LAST_AUDIT = await auditWebsite('https://bagussedana.github.io');
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buildClientProposalHtml(LAST_AUDIT, LAST_META));
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`AgencyForge ID berjalan di http://127.0.0.1:${PORT}`);
});
