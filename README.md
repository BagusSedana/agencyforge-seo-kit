# AgencyForge ID — Live Website SEO Auditor, Proposal PDF & AI Web Agency Kit (MIT)

![AgencyForge ID Cover](assets/00-cover-agencyforge-seo.jpg)

Toolkit **zero-dependency, modal Rp0** untuk freelancer, web agency, dan pemilik UMKM yang ingin mengaudit website secara live, mengekspor **Proposal PDF siap kirim**, mereplikasi struktur UI tanpa AI slop, dan mengoptimasi **Local SEO Google Maps** — dibuat oleh **Bagus Sedana (`@bgsedana`)**.

![Live AgencyForge ID Light SaaS Studio](assets/proof-01-agencyforge-studio.jpg)

---

## Fitur Nyata (Teruji Live di Windows 11)

- **Live Website UX & Local SEO Auditor (`src/lib/site-auditor.mjs`):**
  - Fetch HTML live + ukur kecepatan server (ms) + SSRF-safe (hanya domain publik).
  - Cek otomatis 10 poin kritis: `<title>`, `<meta description>`, tunggal `<h1>`, viewport mobile, waktu respons `<1500ms`, **Schema JSON-LD `LocalBusiness`**, tombol kontak cepat (**WhatsApp / Telp / Maps**), OpenGraph share preview, `alt` gambar, dan HTTPS + Canonical.
- **5 Agency Mega-Prompts Auto-Terisi Temuan Live (`src/lib/agency-prompts.mjs`):**
  1. Replikasi Struktur UI 10-Poin Anti-AI-Slop
  2. Local SEO & Google Business Profile 30 Hari + JSON-LD
  3. Reverse-Engineer Kompetitor & Positioning 1 Kalimat
  4. Pack 6 Foto Bisnis Konsisten (Style Anchor)
  5. Pesan Pitch WhatsApp/Email Anti-Spam berbasis bukti audit
- **1-Klik Printable Client Proposal HTML → PDF (`/api/proposal`):** Laporan audit 10 poin + paket rekomendasi siap Print-to-PDF ke prospek UMKM!
- **Light SaaS Control Room (`http://127.0.0.1:4830`):** UI bersih responsif, zero `npm install`.

---

## Quick Start (30 Detik)

```bash
git clone https://github.com/BagusSedana/agencyforge-seo-kit.git
cd agencyforge-seo-kit

# 1. Jalankan Light SaaS Studio di http://127.0.0.1:4830
node src/server.mjs

# 2. Atau audit cepat lewat CLI & export Proposal HTML + 5 Prompts:
node src/cli/audit-cli.mjs https://bagussedana.github.io --brand "Bagus Sedana Studio" --city "Bali"
```

Dibuat oleh **[Bagus Sedana](https://bagussedana.github.io/)** · Kelas lengkap di **[Classai.id (@bgsedana)](https://classai.id/@bgsedana)**
