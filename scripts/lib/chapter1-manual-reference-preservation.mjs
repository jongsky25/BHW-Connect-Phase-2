import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// Only these new source references may extend the historical no-change audits.
// Pin the manifest too: changing its own figure hashes cannot authorize new bytes.
const additions = [
  ['content/training/day1-basic-competencies/manual-references/chapter1.json', 'ecc13635a7ea05ce19a7729a2fe5c4c743377c5a5efffe38228d64869c337299'],
  ['public/training/manual-2022/communication-questions-4f91035253d7.png', '4f91035253d7c8defcd778f362970d0ff2fba8b85cf2d74ea773c3eb84b8147c'],
  ['public/training/manual-2022/five-whys-7ff5ccc5cc17.png', '7ff5ccc5cc172b54f872516d1da67c7af886290c4a26f22a9514a777f8292741'],
  ['public/training/manual-2022/priority-table-240812e8b826.png', '240812e8b826f97495918290e5a3ab9f3c90dfd991968bfa0e7efd89005ba13c'],
  ['public/training/manual-2022/safety-table-1-8008b60af5c8.png', '8008b60af5c8dc400d6f519695c4d90d87cdf55fd6e3e415e26fe696fe35e91d'],
  ['public/training/manual-2022/safety-table-2-03e7ebfea21f.png', '03e7ebfea21fe5a7d17e2140168253d1f875dc056b5cefc02d8acece39efd969'],
  // Chapter 2 extends the same manual. Verify the passages and every new figure independently.
  ['src/lib/elearning/chapter2-passages.json', '342fec781a4b3bc8389c941026d69c81fb425206cae48f2e8776a88b9f967faa'],
  ['public/training/manual-2022/chapter2-p31-1e668af78b0f.png', '1e668af78b0f3208d91216ed9ae44d98ca778c2838523a876ed1aa22b9c94cd6'],
  ['public/training/manual-2022/chapter2-p32-48a1c03d5009.png', '48a1c03d50094714bab5a937bfdc9adef99611a6c8e4c290cbd0c005c0c144d8'],
  ['public/training/manual-2022/chapter2-p33-a099c24ac726.png', 'a099c24ac726719df5b49f7d532789463ea23a7a7ccedd49cdc0fdc8fd7ba349'],
  ['public/training/manual-2022/chapter2-p34-2e3075cb0d47.png', '2e3075cb0d47c6fd9db9ef784af722dbb72ab4034e6181130655a0927caa0c15'],
  ['public/training/manual-2022/chapter2-p35-2afd2da46830.png', '2afd2da4683083b437cd018a85f206cbdfef98189136a222d1a721844c0878f0'],
  ['public/training/manual-2022/chapter2-p55-8c2be3c2c473.png', '8c2be3c2c473a24ebcad6fdcd952748f74d043d742bc89f4feecc57212343666'],
];

export function chapter1ManualReferenceExclusions() {
  return additions.map(([path, expected]) => {
    const actual = createHash('sha256').update(readFileSync(path)).digest('hex');
    assert.equal(actual, expected, 'Manual reference drift: ' + path);
    return ':(exclude)' + path;
  });
}
