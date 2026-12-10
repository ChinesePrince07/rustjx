import { afterEach, beforeEach, expect, setSystemTime, test } from "bun:test";
import { cachedPage, forgetPage, rememberPage } from "../react/page-cache";
import type { LoadedPage } from "../react/page-cache";

function page(href: string, keys?: string[]): LoadedPage {
  return {
    href,
    expiresAt: Date.now() + 1_000,
    noStore: false,
    page: {
      lang: "en",
      buildId: "test-build",
      view: "post",
      props: {},
      head: "",
      revalidation: keys && { cursor: "test-1", keys },
    },
  };
}

beforeEach(() => setSystemTime(new Date("2026-01-01T00:00:00Z")));
afterEach(() => {
  forgetPage();
  setSystemTime();
});

test("remembering a fresh page makes it available by URL", () => {
  const entry = page("/post");
  rememberPage(entry.href, entry);
  expect(cachedPage(entry.href)).toBe(entry);
  expect(cachedPage("/missing")).toBeUndefined();
});

test("expired pages are skipped on insert and miss at their expiry time", () => {
  const entry = page("/post");
  rememberPage(entry.href, entry);
  setSystemTime(new Date(entry.expiresAt - 1));
  expect(cachedPage(entry.href)).toBe(entry);
  setSystemTime(new Date(entry.expiresAt));
  expect(cachedPage(entry.href)).toBeUndefined();
  const expired = { ...entry, href: "/expired" };
  rememberPage(expired.href, expired);

  setSystemTime(new Date(entry.expiresAt - 1));
  expect(cachedPage(entry.href)).toBeUndefined();
  expect(cachedPage(expired.href)).toBeUndefined();
});

test("no-store pages are skipped and replace any older cached response", () => {
  const entry = page("/post");
  rememberPage(entry.href, entry);
  rememberPage(entry.href, { ...entry, noStore: true });
  expect(cachedPage(entry.href)).toBeUndefined();
});

test("the 33rd page evicts the least recently used entry", () => {
  for (let i = 0; i < 32; i++) {
    const entry = page(`/post/${i}`);
    rememberPage(entry.href, entry);
  }
  expect(cachedPage("/post/0")).toBeDefined();
  const newest = page("/post/32");
  rememberPage(newest.href, newest);

  expect(cachedPage("/post/1")).toBeUndefined();
  expect(cachedPage("/post/0")).toBeDefined();
  expect(cachedPage(newest.href)).toBe(newest);
});

test("forgetting a URL leaves other entries in the cache", () => {
  const entry = page("/post");
  const other = page("/other");
  rememberPage(entry.href, entry);
  rememberPage(other.href, other);
  forgetPage(entry.href);

  expect(cachedPage(entry.href)).toBeUndefined();
  expect(cachedPage(other.href)).toBe(other);
});

test("forgetting a revalidation key removes every matching page", () => {
  const first = page("/post", ["p:posts"]);
  const second = page("/archive", ["p:archive", "p:posts"]);
  const unrelated = page("/related", ["p:posts:featured"]);
  const unstamped = page("/other");
  for (const entry of [first, second, unrelated, unstamped]) {
    rememberPage(entry.href, entry);
  }
  forgetPage("p:posts");

  expect(cachedPage(first.href)).toBeUndefined();
  expect(cachedPage(second.href)).toBeUndefined();
  expect(cachedPage(unrelated.href)).toBe(unrelated);
  expect(cachedPage(unstamped.href)).toBe(unstamped);
});

test("forgetting without a key clears the whole cache", () => {
  const first = page("/post", ["p:posts"]);
  const second = page("/other");
  rememberPage(first.href, first);
  rememberPage(second.href, second);
  forgetPage();

  expect(cachedPage(first.href)).toBeUndefined();
  expect(cachedPage(second.href)).toBeUndefined();
});
