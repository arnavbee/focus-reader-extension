// Run with: node --test
// Loads focus.js as the browser would, with just enough DOM stubbed to reach chunkText.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = vm.createContext({ document: { addEventListener() {} } });
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "focus.js"), "utf8"), context);
const chunkText = (text, max) => Array.from(context.chunkText(text, max));

const words = (s) => s.split(/\s+/).filter(Boolean);
const filler = "This sentence is only here to push the paragraph past the two hundred character limit. ".repeat(3);

const cases = {
  "a decimal": "The model costs 3.14 dollars per million tokens today. " + filler,
  "a domain name": "He posted the results on example.com before anyone noticed. " + filler,
  "a version number": filler + "It only broke after we moved to version 2.0.1 of the library",
  "a full stop inside closing quotes": "She told the room “we ship on Friday.” Then nobody spoke. " + filler,
  "a full stop inside brackets": "It worked (at least on my laptop.) The server disagreed. " + filler,
  "leading ellipsis": "...and that was the end of it. " + filler,
  "one very long sentence": "word ".repeat(120) + "end."
};

for (const [name, text] of Object.entries(cases)) {
  test(`keeps every word: ${name}`, () => {
    const chunks = chunkText(text, 200);
    assert.deepStrictEqual(words(chunks.join(" ")), words(text));
    for (const c of chunks) assert.ok(c.length <= 200, `chunk of ${c.length} chars`);
  });
}

test("breaks after a quoted sentence, not in the middle of the next one", () => {
  assert.deepStrictEqual(chunkText("He said “go now.” Then we all left.", 20), ["He said “go now.”", "Then we all left."]);
});

test("a list number stays with its sentence", () => {
  const chunks = chunkText("1. " + filler, 200);
  assert.match(chunks[0], /^1\. This sentence/);
});
