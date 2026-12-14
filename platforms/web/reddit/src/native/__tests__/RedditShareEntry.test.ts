import {context, getShareData} from "@devvit/client";
import {clearRedditShareEntry, encodeRedditShareEntry, parseRedditShareEntry, readRedditShareEntry} from "../RedditShareEntry";
import {readRedditShareHandoff} from "../RedditShareHandoff";

jest.mock("@devvit/client", () => ({context: {postId: "t3_example"}, getShareData: jest.fn()}));
const challengeId = `live_${"a".repeat(64)}`;
const encoded = JSON.stringify({v: 1, kind: "live-race", challengeId});
const values = new Map<string, string>();
const storage = {getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => {values.set(key, value);}, removeItem: (key: string) => {values.delete(key);}};

beforeEach(() => {
  values.clear(); jest.mocked(getShareData).mockReturnValue(undefined);
  (context as {postId: string}).postId = "t3_example";
  Object.defineProperty(globalThis, "window", {value: {sessionStorage: storage}, configurable: true});
});

it.each([undefined, null, "", "null", "[]", "{}", "x".repeat(1025),
  JSON.stringify({v: 2, kind: "game"}), JSON.stringify({v: 1, kind: "game", coins: 100}),
  JSON.stringify({v: 1, kind: "live-race", challengeId: "https://attacker.example"}),
  JSON.stringify({v: 1, kind: "live-race", challengeId, token: "reward"}),
  JSON.stringify({v: 1, kind: "referral", token: "a".repeat(43)})])("ignores unrecognized or malformed share data: %s", value => {
  expect(parseRedditShareEntry(value)).toBeNull();
});

it("round-trips the exact existing live challenge contract without accepting a seat", () => {
  expect(parseRedditShareEntry(encoded)).toEqual({v: 1, kind: "live-race", challengeId});
  expect(encodeRedditShareEntry({v: 1, kind: "live-race", challengeId})).toBe(encoded);
  expect(() => encodeRedditShareEntry({v: 1, kind: "live-race", challengeId: "other"})).toThrow();
  expect(parseRedditShareEntry(JSON.stringify({v: 1, kind: "game"}))).toEqual({v: 1, kind: "game"});
});

it("retains bounded inline data through expansion/login, then clears it on explicit acceptance or dismissal", () => {
  jest.mocked(getShareData).mockReturnValue(encoded);
  expect(readRedditShareHandoff(1000)).toBe(encoded);
  jest.mocked(getShareData).mockReturnValue(undefined);
  expect(readRedditShareEntry(2000)).toEqual({v: 1, kind: "live-race", challengeId});
  clearRedditShareEntry();
  expect(readRedditShareEntry(2001)).toBeNull();
});

it("never revives an invitation in another post or after the handoff lifetime", () => {
  jest.mocked(getShareData).mockReturnValue(encoded); readRedditShareHandoff(1000);
  jest.mocked(getShareData).mockReturnValue(undefined);
  (context as {postId: string}).postId = "t3_other";
  expect(readRedditShareEntry(2000)).toBeNull();
  (context as {postId: string}).postId = "t3_example";
  jest.mocked(getShareData).mockReturnValue(encoded); readRedditShareHandoff(1000);
  jest.mocked(getShareData).mockReturnValue(undefined);
  expect(readRedditShareEntry(901001)).toBeNull();
});

it("lets a malformed new host link retire an older cached invitation", () => {
  jest.mocked(getShareData).mockReturnValue(encoded); readRedditShareHandoff(1000);
  jest.mocked(getShareData).mockReturnValue('{"v":1,"kind":"live-race","coins":100}');
  expect(readRedditShareEntry(2000)).toBeNull();
  expect(values.size).toBe(0);
});
