#!/usr/bin/env node
/**
 * audit-cli.mjs — Live Website SEO & Local Business CLI Auditor
 * Exports real JSON audit + client-ready printable HTML Proposal!
 *
 * Usage:
 *   node src/cli/audit-cli.mjs https://bagussedana.github.io --brand "Bagus Sedana Studio" --city "Bali"
 */

import fs from 'node:fs';
import path from 'node:path';
import { auditWebsite } from '../lib/site-auditor.mjs';
import { buildAgencyPromptPack, buildClientProposalHtml } from '../lib/agency-prompts.mjs';

const args = process.argv.slice(2);
const targetUrl = args.find((a) => !a.startsWith('--')) || 'https://bagussedana.github.io';
const getOpt = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const brand = getOpt('--brand', '');
const city = getOpt('--city', 'Bali');
const niche = getOpt('--niche', 'Jasa Digital & UMKM');

async function main() {
  console.log('====================================================================');
  console.log('  AGENCYFORGE ID — LIVE WEBSITE UX & LOCAL SEO AUDITOR (RP0)');
  console.log('====================================================================');
  console.log(`Auditing live URL: ${targetUrl} ...`);

  const audit = await auditWebsite(targetUrl);
  const prompts = buildAgencyPromptPack(audit, { businessName: brand, city, niche });
  const proposalHtml = buildClientProposalHtml(audit, { businessName: brand, city, niche });

  console.log(`Final URL   : ${audit.url} (HTTP ${audit.httpStatus} · ${audit.responseMs}ms · ${audit.htmlKb} KB)`);
  console.log(`Audit Score : ${audit.score}/100 — ${audit.grade} (${audit.passedCount}/${audit.totalChecks} PASS)`);
  console.log('--------------------------------------------------------------------');
  for (const c of audit.checks) {
    console.log(`${c.pass ? '[PASS]' : '[FIX ]'} ${c.id} (${c.category}): ${c.item}`);
    if (!c.pass) console.log(`       -> ${c.detail}`);
  }
  console.log('--------------------------------------------------------------------');

  const outDir = path.resolve(process.cwd(), 'output');
  fs.mkdirSync(outDir, { recursive: true });
  const slug = audit.hostname.replace(/[^a-z0-9]/gi, '-').toLowerCase();
  const propPath = path.join(outDir, `proposal-${slug}.html`);
  const promptPath = path.join(outDir, `prompts-${slug}.md`);

  fs.writeFileSync(propPath, proposalHtml, 'utf8');
  fs.writeFileSync(
    promptPath,
    prompts.map((p) => `## ${p.title} (${p.tag})\n\n\`\`\`text\n${p.prompt}\n\`\`\``).join('\n\n---\n\n'),
    'utf8'
  );

  console.log('Client Proposal HTML :', propPath);
  console.log('5 Agency Prompts MD  :', promptPath);
}

main().catch((err) => {
  console.error('AUDIT ERROR:', err.message);
  process.exit(1);
});
