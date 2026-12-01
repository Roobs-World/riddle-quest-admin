import {createHash} from "node:crypto";
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import type {YouTubeLocale, YouTubeRiddle} from "../../../../src/gameplay/local/types.ts";

type ContentDocument = {
  schemaVersion: 1;
  contentVersion: string;
  releaseReady: boolean;
  fixture: boolean;
  locales: YouTubeLocale[];
  classicOrder: string[];
  dailySchedule: {scheduleVersion: number; segments: Array<{startsOn: string; canonicalIds: string[]}>};
  packs: Record<YouTubeLocale, Record<string, Omit<YouTubeRiddle, "canonicalId">>>;
};
type ContentReview = {
  schemaVersion: 1;
  sourceSha256: string;
  sourceRiddleCount: number;
  locales: YouTubeLocale[];
  excluded: Array<{id: string; rule: string; reason: string}>;
};

const canonicalContent = fileURLToPath(new URL("../../../../src/content/generated/youtube-content-v1.json", import.meta.url));
const reviewedContent = new URL("../content/reviewed-content.json", import.meta.url);
const generatedContent = fileURLToPath(new URL("../build/content/playgama-content-v1.json", import.meta.url));
const digest = (value: string): string => createHash("sha256").update(value).digest("hex");
const sameIds = (left: string[], right: string[]): boolean =>
  JSON.stringify([...left].sort()) === JSON.stringify([...right].sort());

/** Curates only the pinned multilingual source; upstream edits require a new editorial review. */
export function readPlaygamaContent(contentPath = canonicalContent) {
  const canonicalSource = readFileSync(contentPath, "utf8");
  const review = JSON.parse(readFileSync(reviewedContent, "utf8")) as ContentReview;
  if (review.schemaVersion !== 1 || digest(canonicalSource) !== review.sourceSha256) {
    throw new Error("Playgama content source changed: review every locale before updating the content review");
  }
  const original = JSON.parse(canonicalSource) as ContentDocument;
  const excludedIds = review.excluded.map(({id}) => id);
  const excluded = new Set(excludedIds);
  if (excluded.size !== excludedIds.length || review.excluded.some(({rule, reason}) => !rule || !reason) ||
      original.schemaVersion !== 1 || original.releaseReady !== true || original.fixture !== false ||
      original.classicOrder.length !== review.sourceRiddleCount ||
      new Set(original.classicOrder).size !== original.classicOrder.length ||
      !sameIds(original.locales, review.locales) || !sameIds(Object.keys(original.packs), review.locales) ||
      excludedIds.some(id => !original.classicOrder.includes(id))) {
    throw new Error("Playgama content review does not match the canonical release contract");
  }
  const retain = (ids: string[]): string[] => ids.filter(id => !excluded.has(id));
  const classicOrder = retain(original.classicOrder);
  const dailySchedule = {...original.dailySchedule, segments: original.dailySchedule.segments.map(segment =>
    ({...segment, canonicalIds: retain(segment.canonicalIds)}))};
  if (classicOrder.length === 0 || dailySchedule.scheduleVersion !== dailySchedule.segments.length ||
      dailySchedule.segments.length === 0 || dailySchedule.segments.some(segment =>
        segment.canonicalIds.length === 0 || new Set(segment.canonicalIds).size !== segment.canonicalIds.length ||
        segment.canonicalIds.some(id => !classicOrder.includes(id)))) {
    throw new Error("Playgama curation would leave an invalid Classic or Daily schedule");
  }
  const packs = Object.fromEntries(original.locales.map(locale => {
    if (!sameIds(Object.keys(original.packs[locale]), original.classicOrder)) {
      throw new Error(`Playgama source locale has missing or unexpected riddles: ${locale}`);
    }
    return [locale, Object.fromEntries(classicOrder.map(id => [id, original.packs[locale][id]]))];
  })) as ContentDocument["packs"];
  const versionDigest = digest(JSON.stringify({schemaVersion: review.schemaVersion,
    sourceSha256: review.sourceSha256, excludedIds: [...excluded].sort()}));
  const document: ContentDocument = {...original, contentVersion: `playgama-content-v1-${versionDigest.slice(0, 16)}`,
    classicOrder, dailySchedule, packs};
  const source = `${JSON.stringify(document)}\n`;
  return {document, source, contentSha256: digest(source), review, original};
}

/** Keeps the shared pack splitter and runtime parser; only Playgama selects this generated input. */
export function preparePlaygamaContent(contentPath = canonicalContent): string {
  const {source} = readPlaygamaContent(contentPath);
  mkdirSync(path.dirname(generatedContent), {recursive: true});
  writeFileSync(generatedContent, source);
  return generatedContent;
}
