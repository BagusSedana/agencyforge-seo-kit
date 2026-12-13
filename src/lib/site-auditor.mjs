/**
 * site-auditor.mjs — Live Website UX, On-Page SEO & Local Business Auditor
 * Zero dependencies, real live HTTP fetch + HTML inspection (SSRF-protected: blocks localhost/private IPs).
 */

import dns from 'node:dns/promises';
import net from 'node:net';

function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    return false;
  }
  const low = ip.toLowerCase();
  return low === '::1' || low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe80');
}

export async function validatePublicUrl(rawUrl) {
  let normalized = String(rawUrl || '').trim();
  if (!normalized) throw new Error('Masukkan URL website terlebih dahulu.');
  if (!/^https?:\/\//i.test(normalized)) normalized = 'https://' + normalized;
  const u = new URL(normalized);
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('Hanya protokol http/https yang diizinkan.');
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Audit hanya diizinkan untuk domain publik (bukan localhost/intranet).');
  }
  const addrs = await dns.lookup(host, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) {
    throw new Error('Host mengarah ke IP lokal/privat — diblokir demi keamanan.');
  }
  return u;
}

function stripTags(s) {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function auditWebsite(rawUrl) {
  const u = await validatePublicUrl(rawUrl);
  const t0 = Date.now();
  const res = await fetch(u.toString(), {
    redirect: 'follow',
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; AgencyForgeAudit/1.0; +https://github.com/BagusSedana)',
      Accept: 'text/html,application/xhtml+xml',
    },
    signal: AbortSignal.timeout(15000),
  });
  const responseMs = Date.now() - t0;
  const html = await res.text();
  const finalUrl = res.url || u.toString();
  const isHttps = finalUrl.startsWith('https://');

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : '';

  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const metaDesc = descMatch ? descMatch[1].trim() : '';

  const viewportMatch = html.match(/<meta[^>]+name=["']viewport["']/i);
  const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i);
  const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["']/i);
  const ogImgMatch = html.match(/<meta[^>]+property=["']og:image["']/i);
  const jsonLdBlocks = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  const hasLocalSchema = jsonLdBlocks.some((b) => /LocalBusiness|Organization|Restaurant|Store|MedicalBusiness|Hotel|LodgingBusiness/i.test(b));

  const h1Matches = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi) || [];
  const h1List = h1Matches.map((m) => stripTags(m)).filter(Boolean);
  const h2Count = (html.match(/<h2\b/gi) || []).length;

  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  const imgsMissingAlt = imgTags.filter((tag) => !/\balt\s*=\s*["'][^"']+["']/i.test(tag)).length;

  const hasWhatsAppCta = /(wa\.me|api\.whatsapp\.com|whatsapp)/i.test(html);
  const hasPhoneCta = /href=["']tel:/i.test(html);
  const hasMapsEmbed = /(maps\.google|google\.com\/maps|goo\.gl\/maps)/i.test(html);

  const htmlKb = Math.round(Buffer.byteLength(html, 'utf8') / 1024);

  const checks = [
    {
      id: 'SEO-01',
      category: 'On-Page SEO',
      item: 'Tag <title> Optimal (30–65 karakter)',
      pass: title.length >= 25 && title.length <= 70,
      impact: 'Tinggi',
      detail: title ? `"${title.slice(0, 68)}" (${title.length} kar.)` : 'Tag <title> kosong — wajib diisi kata kunci + kota!',
      fix: 'Tulis judul format: [Jasa Utama] di [Kota] — [Nama Brand] (50–60 karakter).',
    },
    {
      id: 'SEO-02',
      category: 'On-Page SEO',
      item: 'Meta Description Menarik (70–160 karakter)',
      pass: metaDesc.length >= 70 && metaDesc.length <= 165,
      impact: 'Tinggi',
      detail: metaDesc ? `${metaDesc.length} karakter terdeteksi` : 'Tidak ada meta description — Google akan memotong teks acak.',
      fix: 'Tambahkan <meta name="description"> 120–155 karakter berisi manfaat + CTA klik.',
    },
    {
      id: 'SEO-03',
      category: 'Struktur UX',
      item: 'Heading H1 Tunggal & Jelas',
      pass: h1List.length === 1,
      impact: 'Sedang',
      detail: h1List.length === 1 ? `1 H1: "${h1List[0].slice(0, 52)}"` : `Ditemukan ${h1List.length} tag H1 (ideal: tepat 1 H1).`,
      fix: 'Pastikan halaman punya tepat 1 <h1> hero yang menjelaskan penawaran utama dalam 1 kalimat.',
    },
    {
      id: 'MOB-01',
      category: 'Mobile & Speed',
      item: 'Meta Viewport Responsif Mobile',
      pass: Boolean(viewportMatch),
      impact: 'Tinggi',
      detail: viewportMatch ? 'Tag viewport mobile aktif' : 'Tag viewport tidak ditemukan — tampilan rusak di HP!',
      fix: 'Pasang <meta name="viewport" content="width=device-width, initial-scale=1"> di <head>.',
    },
    {
      id: 'SPD-01',
      category: 'Mobile & Speed',
      item: 'Waktu Respons Server Cepat (< 1.500 ms)',
      pass: responseMs < 1500,
      impact: 'Tinggi',
      detail: `${responseMs} ms (ukuran HTML ${htmlKb} KB, HTTP ${res.status})`,
      fix: 'Aktifkan CDN (Cloudflare/Vercel/Netlify) & kompres gambar ke WebP di bawah 150 KB.',
    },
    {
      id: 'LOC-01',
      category: 'Local SEO',
      item: 'Schema JSON-LD (LocalBusiness / Organization)',
      pass: hasLocalSchema,
      impact: 'Tinggi',
      detail: hasLocalSchema ? `${jsonLdBlocks.length} blok JSON-LD bisnis terdeteksi` : 'Belum ada JSON-LD LocalBusiness — kurang kuat di Google Maps/Search.',
      fix: 'Sisipkan JSON-LD LocalBusiness berisi nama usaha, alamat, jam buka, telepon & koordinat.',
    },
    {
      id: 'LOC-02',
      category: 'Konversi Klien',
      item: 'Tombol Kontak Cepat (WhatsApp / Telepon / Maps)',
      pass: hasWhatsAppCta || hasPhoneCta || hasMapsEmbed,
      impact: 'Tinggi',
      detail: [hasWhatsAppCta ? 'WhatsApp' : null, hasPhoneCta ? 'Telp' : null, hasMapsEmbed ? 'Google Maps' : null].filter(Boolean).join(', ') || 'Belum ada tombol WA/Telp/Maps langsung di HTML.',
      fix: 'Tambahkan tombol WhatsApp melayang & link arah Google Maps di atas lipatan layar (above the fold).',
    },
    {
      id: 'SOC-01',
      category: 'Social & Share',
      item: 'OpenGraph Preview (og:title & og:image)',
      pass: Boolean(ogTitleMatch && ogImgMatch),
      impact: 'Sedang',
      detail: ogTitleMatch && ogImgMatch ? 'Preview share WA/IG/FB lengkap' : 'Preview gambar saat link dibagikan ke WhatsApp belum lengkap.',
      fix: 'Tambahkan og:title, og:description, dan og:image (1200×630) agar link terlihat mahal saat dishare.',
    },
    {
      id: 'ACC-01',
      category: 'Aksesibilitas',
      item: 'Atribut Alt pada Gambar (SEO Gambar)',
      pass: imgTags.length === 0 || imgsMissingAlt === 0,
      impact: 'Sedang',
      detail: imgTags.length ? `${imgTags.length - imgsMissingAlt}/${imgTags.length} gambar punya alt deskriptif` : 'Tidak ada tag <img> langsung di HTML awal.',
      fix: 'Isi atribut alt deskriptif di semua gambar produk/layanan untuk aksesibilitas & Google Images.',
    },
    {
      id: 'SEC-01',
      category: 'Keamanan',
      item: 'Protokol HTTPS & Canonical URL',
      pass: isHttps && Boolean(canonicalMatch),
      impact: 'Sedang',
      detail: `${isHttps ? 'HTTPS aktif' : 'Belum HTTPS'} · ${canonicalMatch ? 'Canonical OK' : 'Canonical belum dipasang'}`,
      fix: 'Pastikan redirect otomatis ke HTTPS dan pasang <link rel="canonical">.',
    },
  ];

  const weights = { Tinggi: 13, Sedang: 7 };
  let totalWeight = 0;
  let earnedWeight = 0;
  for (const c of checks) {
    const w = weights[c.impact] || 10;
    totalWeight += w;
    if (c.pass) earnedWeight += w;
  }
  const score = Math.round((earnedWeight / totalWeight) * 100);
  const failedChecks = checks.filter((c) => !c.pass);

  // Category breakdown for dashboard chart
  const categories = ['On-Page SEO', 'Mobile & Speed', 'Local SEO', 'Konversi Klien', 'Struktur UX'];
  const breakdown = categories.map((cat) => {
    const list = checks.filter((c) => c.category === cat);
    const pct = list.length ? Math.round((list.filter((c) => c.pass).length / list.length) * 100) : 100;
    return { category: cat, score: pct };
  });

  return {
    auditedAt: new Date().toISOString(),
    url: finalUrl,
    hostname: new URL(finalUrl).hostname,
    httpStatus: res.status,
    responseMs,
    htmlKb,
    score,
    grade: score >= 85 ? 'A (Kuat)' : score >= 65 ? 'B (Perlu Optimasi)' : 'C (Peluang Redesign Besar)',
    passedCount: checks.length - failedChecks.length,
    totalChecks: checks.length,
    title,
    metaDesc,
    h1Count: h1List.length,
    h2Count,
    imgCount: imgTags.length,
    imgsMissingAlt,
    breakdown,
    checks,
    failedChecks,
  };
}
