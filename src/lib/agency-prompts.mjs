/**
 * agency-prompts.mjs — 5 Curated Agency & Local SEO Mega-Prompts
 * Automatically populated with real live audit findings from site-auditor.mjs!
 */

export function buildAgencyPromptPack(audit, { businessName, city, niche } = {}) {
  const brand = (businessName || audit.hostname.replace(/^www\./, '').split('.')[0] || 'Bisnis Klien').trim();
  const lokasi = (city || 'Bali / Jakarta').trim();
  const bidang = (niche || 'UMKM / Jasa Profesional').trim();

  const issueBullets = audit.failedChecks.length
    ? audit.failedChecks.map((f, i) => `${i + 1}. [${f.category}] ${f.item} — ${f.detail}`).join('\n')
    : '- Struktur dasar sudah cukup baik; fokus pada konversi, kecepatan, dan dominasi Google Maps lokal.';

  return [
    {
      id: 'ui-clone',
      title: '1. Prompt Replikasi Struktur UI Anti-AI-Slop (10-Poin)',
      tag: 'UI Design · @ErnestoSOFTWARE',
      prompt: `Kamu adalah Senior UI/UX Designer & Frontend Engineer. Replikasi struktur desain dari screenshot referensi yang saya lampirkan untuk proyek website baru **${brand}** (${bidang}, ${lokasi}).

ATURAN REPLIKASI 10-POIN (WAJIB):
1. Layout Grid: Ikuti proporsi kolom, padding, dan ritme vertikal referensi secara presisi.
2. Hierarki Tipografi: Tentukan skala font jelas (Hero H1, H2 section, body 15-16px, caption), DILARANG memakai font generik default atau teks menumpuk.
3. Palet Warna Terkontrol: 1 warna background utama, 1 warna surface kartu, 1 warna aksen khas ${brand} — DILARANG gradien ungu neon AI slop!
4. Komponen & Radius: Konsisten pada border-radius, hairline border 1px, dan state hover/focus.
5. Perbaiki temuan audit website lama (${audit.url}, skor ${audit.score}/100):
${issueBullets}
6. Pastikan 100% responsif mulai layar HP 360px sampai monitor 24 inci, dengan tombol WhatsApp CTA jelas di atas lipatan layar (above the fold).`,
    },
    {
      id: 'local-seo',
      title: '2. Prompt Local SEO & Google Business Profile 30 Hari',
      tag: 'Local SEO · @bloggersarvesh',
      prompt: `Kamu adalah Konsultan Local SEO & Google Maps spesialis bisnis lokal Indonesia.

DATA AUDIT LIVE WEBSITE KLIEN:
- Bisnis: ${brand} (${bidang}) | Kota: ${lokasi}
- Website: ${audit.url} | Skor Audit Teknis: ${audit.score}/100 (${audit.responseMs}ms)
- Kekurangan Terdeteksi:
${issueBullets}

TUGAS:
1. Buat daftar 7 faktor ranking Google Maps (Google Business Profile) tercepat untuk mengalahkan 3 kompetitor teratas di ${lokasi}.
2. Tulis ulang Tag <title> (55 kar.), Meta Description (145 kar.), dan 1 blok JSON-LD \`LocalBusiness\` siap pasang untuk ${brand}.
3. Susun kalender 12 postingan Google Business Profile (3x/minggu selama 30 hari) + 5 template balasan ulasan Google (positif & keluhan) yang natural dan mengandung kata kunci lokal "${bidang} ${lokasi}".`,
    },
    {
      id: 'competitor',
      title: '3. Prompt Reverse-Engineer Kompetitor & Posisi Harga',
      tag: 'Strategy · @alex_verem',
      prompt: `Lakukan analisa kompetitif mendalam untuk bisnis **${brand}** (${bidang} di ${lokasi}) melawan 3 kompetitor lokal teratasnya.

Gunakan struktur riset berikut:
1. Peta Paket & Harga: Bagaimana kompetitor membungkus penawaran mereka (entry, paket utama, premium)?
2. Celah Pengalaman Pelanggan: Apa 5 keluhan paling sering muncul di ulasan bintang 1-3 kompetitor di Google Maps?
3. Diferensiasi 1 Kalimat: Rumuskan 1 kalimat positioning tajam yang hanya bisa diklaim ${brand}.
4. Penawaran "No-Brainer" di Hero Website: 1 headline + 1 subheadline + 1 CTA WhatsApp yang langsung menjawab ketakutan terbesar calon pembeli.`,
    },
    {
      id: 'photo-pack',
      title: '4. Prompt Pack Foto Bisnis Konsisten (ChatGPT / Gemini)',
      tag: 'Visual · @iyadirviansyah',
      prompt: `Saya sedang merancang website untuk **${brand}** (${bidang}, ${lokasi}) dan butuh **6 foto placeholder yang seragam** (pencahayaan, tone warna, dan gaya kamera konsisten agar tidak kelihatan tempelan dari situs stok berbeda).

Buatkan 6 prompt foto bahasa Inggris yang memakai **Style Anchor IDENTIK** di semua prompt:
- Style Anchor: Natural architectural daylight, authentic editorial documentary photography, 35mm lens, warm neutral color palette, clean uncluttered composition, NO text, NO watermark.
- Foto 1: Hero utama (suasana tempat/tim profesional menyambut klien, landscape 16:9)
- Foto 2-4: 3 foto layanan unggulan ${bidang} (rasio 4:3)
- Foto 5: Detail kualitas pengerjaan/produk close-up (rasio 1:1)
- Foto 6: Foto profil tim ramah untuk section "Tentang Kami" (rasio 4:5)`,
    },
    {
      id: 'client-pitch',
      title: '5. Pesan Pitch WhatsApp/Email Berbasis Bukti Audit Live',
      tag: 'Closing Klien · Anti-Spam',
      prompt: `Halo tim ${brand}, salam kenal! Saya barusan lihat website ${audit.hostname} — layanan ${bidang}-nya keren, tapi saat saya cek cepat pakai audit teknis tadi, ada ${audit.failedChecks.length || 2} hal penting yang diam-diam bisa mengurangi klik dari Google Maps & HP:

${audit.failedChecks.slice(0, 3).map((f) => `• ${f.item} (${f.detail})`).join('\n') || '• Optimasi kecepatan loading, schema LocalBusiness Google Maps, dan tombol CTA WhatsApp lebih menonjol.'}

Saya sudah buatkan ringkasan audit singkat + 1 contoh konsep tampilan hero yang lebih rapi khusus buat ${brand} (gratis buat dilihat dulu). Boleh saya kirimkan file auditnya ke sini?`,
    },
  ];
}

export function buildClientProposalHtml(audit, { businessName, city, niche } = {}) {
  const brand = (businessName || audit.hostname).trim();
  const lokasi = (city || 'Indonesia').trim();
  const bidang = (niche || 'Bisnis & Layanan Lokal').trim();
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const today = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Audit Website & Proposal Local SEO — ${esc(brand)}</title>
<style>
  body { font-family: 'Segoe UI', system-ui, sans-serif; color: #111214; max-width: 900px; margin: 36px auto; padding: 0 24px 60px; line-height: 1.6; }
  .head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #111214; padding-bottom: 18px; margin-bottom: 28px; }
  .score { background: #111214; color: #fff; padding: 14px 22px; border-radius: 14px; text-align: center; }
  .score b { font-size: 32px; display: block; line-height: 1.1; }
  h2 { font-size: 19px; margin: 28px 0 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { text-align: left; padding: 11px 12px; border-bottom: 1px solid #E5E7EB; font-size: 13.5px; }
  th { background: #F9FAFB; font-weight: 700; }
  .ok { color: #059669; font-weight: 700; } .no { color: #DC2626; font-weight: 700; }
  .box { background: #F7F8FA; border: 1px solid #E5E7EB; border-radius: 14px; padding: 18px 20px; margin-top: 18px; }
  @media print { .noprint { display: none; } }
</style></head>
<body>
  <div class="noprint" style="margin-bottom:20px;text-align:right;">
    <button onclick="window.print()" style="background:#111214;color:#fff;border:none;padding:10px 18px;border-radius:10px;font-weight:700;cursor:pointer;">Simpan sebagai PDF (Print)</button>
  </div>
  <div class="head">
    <div>
      <div style="font-size:12px;font-weight:700;letter-spacing:0.1em;color:#71717A;text-transform:uppercase;">LAPORAN AUDIT TEKNIS &amp; LOCAL SEO · ${esc(today)}</div>
      <h1 style="margin:6px 0 4px;font-size:28px;">${esc(brand)}</h1>
      <div style="color:#52525B;font-size:14px;">${esc(audit.url)} · ${esc(bidang)} · ${esc(lokasi)}</div>
    </div>
    <div class="score"><small style="font-size:11px;color:#A1A1AA;">SKOR AUDIT</small><b>${audit.score}/100</b><span style="font-size:12px;color:#34D399;">${esc(audit.grade)}</span></div>
  </div>
  <h2>1. Ringkasan 10 Pemeriksaan Teknis &amp; Konversi</h2>
  <table>
    <thead><tr><th>Kategori</th><th>Pemeriksaan</th><th>Status</th><th>Temuan &amp; Solusi</th></tr></thead>
    <tbody>
      ${audit.checks.map((c) => `<tr>
        <td>${esc(c.category)}</td>
        <td><strong>${esc(c.item)}</strong></td>
        <td class="${c.pass ? 'ok' : 'no'}">${c.pass ? 'PASS' : 'PERLU FIX'}</td>
        <td>${esc(c.detail)}${c.pass ? '' : `<br><small style="color:#52525B;">Saran: ${esc(c.fix)}</small>`}</td>
      </tr>`).join('')}
    </tbody>
  </table>
  <div class="box">
    <h2 style="margin-top:0;">2. Paket Rekomendasi Pengerjaan (Estimasi 5–7 Hari)</h2>
    <ul>
      <li><strong>Redesign Landing Page Anti-AI-Slop:</strong> Tampilan modern responsif 360px–desktop + tombol WhatsApp CTA cepat.</li>
      <li><strong>Optimasi Local SEO &amp; Google Maps:</strong> Pemasangan JSON-LD LocalBusiness, perbaikan Title/Meta, dan 12 jadwal konten GBP.</li>
      <li><strong>Foto Visual Konsisten &amp; Kecepatan:</strong> Kompresi aset WebP + deploy hosting kencang ber-HTTPS.</li>
    </ul>
    <p style="margin-top:12px;font-size:13px;color:#52525B;">Disusun dengan <strong>AgencyForge ID</strong> · @bgsedana</p>
  </div>
</body></html>`;
}
