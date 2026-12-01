import path from "node:path";
import {readProtectedContent} from "../../../../src/content/transport/contentProtection.ts";
import {readPlaygamaContent} from "../tooling/playgamaContent.ts";

/** Audits decrypted emitted bytes, so encrypted or unreachable excluded content cannot pass. */
export async function auditPlaygamaContent(manifest, textFiles) {
  const {document, contentSha256, review, original} = readPlaygamaContent();
  const dailyCount = document.dailySchedule.segments.reduce((sum, segment) => sum + segment.canonicalIds.length, 0);
  if (manifest.schemaVersion !== 1 || manifest.target !== "playgama" || manifest.fixture !== false ||
      manifest.releaseReady !== true || manifest.contentVersion !== document.contentVersion ||
      manifest.contentSha256 !== contentSha256 ||
      JSON.stringify(manifest.locales) !== JSON.stringify(document.locales) ||
      manifest.classicRiddleCount !== document.classicOrder.length || manifest.dailyScheduleEntries !== dailyCount) {
    throw new Error("Playgama manifest does not match its reviewed target-only content");
  }
  const found = new Set();
  let envelopeCount = 0;
  for (const {file, source} of textFiles) {
    const locale = path.basename(file).match(/^playable-pack-([a-z]{2})-[\w-]+\.js$/u)?.[1];
    const envelopes = [...source.matchAll(/\{(?:"contentProtection"|contentProtection):1,(?:"iv"|iv):(["'`])([a-f0-9]{24})\1,(?:"data"|data):(["'`])([a-f0-9]+)\3\}/gu)];
    envelopeCount += envelopes.length;
    if (!locale && envelopes.length) throw new Error(`Unreviewed content payload outside a locale chunk: ${file}`);
    if (!locale) continue;
    if (found.has(locale) || !document.locales.includes(locale) || envelopes.length !== 1) {
      throw new Error(`Playgama locale payload missing, repeated, or unrecognizable: ${locale}`);
    }
    found.add(locale);
    const [, , iv, , data] = envelopes[0];
    const pack = await readProtectedContent({contentProtection: 1, iv, data});
    if (JSON.stringify(pack) !== JSON.stringify(document.packs[locale])) {
      throw new Error(`Playgama emitted locale differs from reviewed content: ${locale}`);
    }
  }
  if (found.size !== document.locales.length || envelopeCount !== document.locales.length) {
    throw new Error("Playgama artifact must contain exactly one reviewed content payload per locale");
  }
  const runtime = textFiles.map(({source}) => source).join("\n");
  for (const {id} of review.excluded) {
    if (runtime.includes(id)) throw new Error(`Excluded Playgama riddle ID remains in emitted bytes: ${id}`);
    for (const locale of document.locales) {
      const text = original.packs[locale][id].text;
      if (runtime.includes(text) || runtime.includes(JSON.stringify(text).slice(1, -1))) {
        throw new Error(`Excluded Playgama riddle text remains in emitted bytes: ${locale}:${id}`);
      }
    }
  }
  return {contentVersion: document.contentVersion, contentSha256, sourceSha256: review.sourceSha256,
    excludedRiddleCount: review.excluded.length, retainedRiddleCount: document.classicOrder.length,
    auditedLocaleCount: found.size};
}
