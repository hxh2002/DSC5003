// 复现（从项目根目录运行；依赖和数据库均不写入工作区）：
// deps=$(mktemp -d /tmp/dsc5003-pglite.XXXXXXXX)
// npm install --prefix "$deps" --no-audit --no-fund --save-exact @electric-sql/pglite@0.6.1
// PGLITE_PREFIX="$deps" node DSC5003-Report/evaluation/feed-index-benchmark.mjs

import assert from 'node:assert/strict';
import { realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cpus, totalmem } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const prefix = process.env.PGLITE_PREFIX;
assert(prefix, '请设置 PGLITE_PREFIX，指向 /tmp 下安装 PGlite 的目录');
const tmp = realpathSync('/tmp');
const deps = realpathSync(prefix);
assert(deps.startsWith(`${tmp}/`), 'PGlite 依赖必须安装在 /tmp 下');
const require = createRequire(join(deps, 'package.json'));
const modulePath = require.resolve('@electric-sql/pglite');
assert(realpathSync(modulePath).startsWith(`${deps}/node_modules/`));
const version = require(join(deps, 'node_modules/@electric-sql/pglite/package.json')).version;
assert.equal(version, '0.6.1');
const { PGlite } = await import(pathToFileURL(modulePath).href);

const sizes = [10_000, 100_000, 500_000];
const warmups = 5;
const repetitions = 21;
const explain = 'EXPLAIN (ANALYZE, BUFFERS, TIMING ON, FORMAT JSON)';
const query = table => `SELECT id, name, price, tips, created_at FROM ${table}
  WHERE status = 'published' AND kind = 'recommend' ORDER BY created_at DESC LIMIT 24`;
const columns = [
  'n', 'variant', 'matching_rows', 'selectivity_pct', 'warmups_per_variant', 'repetitions_per_variant',
  'median_execution_ms', 'median_planning_ms', 'min_execution_ms', 'max_execution_ms',
  'plan', 'sort_method', 'actual_rows', 'rows_removed_by_filter',
  'median_shared_hit_blocks', 'median_shared_read_blocks', 'median_temp_read_blocks',
  'median_temp_written_blocks', 'heap_bytes', 'feed_index_bytes', 'block_size_bytes',
  'shared_buffers', 'work_mem', 'pglite_version', 'postgres_version', 'node_version', 'platform',
  'cpu', 'host_reported_memory_bytes', 'execution_samples_ms_json', 'planning_samples_ms_json',
  'representative_explain_json'
];
const csv = value => {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
const sort = values => [...values].sort((a, b) => a - b);
const median = values => sort(values)[Math.floor(values.length / 2)];
const ms = value => value.toFixed(3);
const planNodes = plan => [plan, ...(plan.Plans ?? []).flatMap(planNodes)];
const planText = plan => `${plan['Node Type']}${plan['Index Name'] ? ` (${plan['Index Name']})` : ''}`
  + (plan.Plans?.length ? ` -> ${plan.Plans.map(planText).join(', ')}` : '');
const lines = [columns.join(',')];
const cases = [
  { table: 'entries_no_index', label: 'no_feed_index' },
  { table: 'entries_indexed', label: 'status_kind_created_desc' }
];

for (const n of sizes) {
  const db = await PGlite.create();
  try {
    await db.exec(`
      SET jit = off;
      SET max_parallel_workers_per_gather = 0;
      SET work_mem = '4MB';
      SET timezone = 'UTC';
      CREATE TABLE entries_no_index (
        id bigint PRIMARY KEY,
        status text NOT NULL CHECK (status IN ('published', 'pending', 'rejected')),
        kind text NOT NULL CHECK (kind IN ('recommend', 'avoid')),
        created_at timestamptz NOT NULL,
        name text NOT NULL,
        price numeric(7,2),
        tips text
      );
      CREATE TABLE entries_indexed (LIKE entries_no_index INCLUDING ALL);
      INSERT INTO entries_no_index
      WITH source AS MATERIALIZED (
        SELECT g, md5('dsc5003-feed-v1:' || g) AS digest FROM generate_series(1, ${n}) AS g
      ), buckets AS (
        SELECT g, digest, (('x' || substr(digest, 1, 4))::bit(16)::int % 100) AS status_bucket,
          (('x' || substr(digest, 5, 4))::bit(16)::int % 100) AS kind_bucket,
          (('x' || substr(digest, 9, 4))::bit(16)::int % 10080) AS jitter_minutes
        FROM source
      ), labeled AS (
        SELECT *, CASE WHEN status_bucket < (CASE WHEN g > ${n} * 0.05 THEN 62 ELSE 80 END)
          THEN 'published' WHEN status_bucket < 95 THEN 'pending' ELSE 'rejected' END AS status
        FROM buckets
      )
      SELECT g, status,
        CASE WHEN kind_bucket < (CASE status WHEN 'published' THEN 88 WHEN 'pending' THEN 82 ELSE 72 END)
          THEN 'recommend' ELSE 'avoid' END,
        timestamptz '2026-01-01 00:00:00+00' + (g::bigint * 525600 / ${n} + jitter_minutes) * interval '1 minute'
          + g * interval '1 microsecond',
        (ARRAY['Noodle House','Claypot Kitchen','Rice Bowl','Tea Room','Dumpling Shop','Market Grill'])[1 + g % 6]
          || ' #' || g,
        CASE WHEN g % 13 <> 0 THEN (800 + (g * 137) % 22000) / 100.0 END,
        CASE WHEN g % 5 <> 0 THEN 'Synthetic dining notes: ' || digest || ' ' || repeat(digest, g % 4) END
      FROM labeled ORDER BY g;
      INSERT INTO entries_indexed SELECT * FROM entries_no_index ORDER BY id;
      CREATE INDEX entries_status_kind_created ON entries_indexed (status, kind, created_at DESC);
      ANALYZE entries_no_index;
      ANALYZE entries_indexed;
    `);
    const { rows: [metadata] } = await db.query(`SELECT version() AS postgres_version,
      current_setting('block_size') AS block_size_bytes, current_setting('shared_buffers') AS shared_buffers,
      current_setting('work_mem') AS work_mem, pg_relation_size('entries_status_kind_created') AS index_bytes,
      (SELECT count(*) FROM entries_no_index WHERE status = 'published' AND kind = 'recommend') AS matching_rows`);
    const results = await Promise.all(cases.map(({ table }) => db.query(query(table))));
    assert.equal(results[0].rows.length, 24);
    assert.deepEqual(results[0].rows, results[1].rows);

    const samples = cases.map(() => []);
    for (let round = 0; round < warmups + repetitions; round++) {
      for (const i of round % 2 ? [1, 0] : [0, 1]) {
        const { rows } = await db.query(`${explain} ${query(cases[i].table)}`);
        const [doc] = rows[0]['QUERY PLAN'];
        assert.equal(doc.Plan['Actual Rows'], 24);
        const nodes = planNodes(doc.Plan);
        if (i === 0) {
          assert(nodes.some(node => node['Node Type'] === 'Seq Scan'));
          assert(nodes.some(node => node['Node Type'] === 'Sort'));
        } else {
          assert(nodes.some(node => node['Index Name'] === 'entries_status_kind_created'));
          assert(!nodes.some(node => node['Node Type'] === 'Sort'));
        }
        if (round >= warmups) samples[i].push(doc);
      }
    }

    for (const [i, { table, label }] of cases.entries()) {
      const docs = samples[i];
      const execution = docs.map(doc => doc['Execution Time']);
      const planning = docs.map(doc => doc['Planning Time']);
      const middle = median(execution);
      const rep = docs.find(doc => doc['Execution Time'] === middle);
      const rootMetric = key => median(docs.map(doc => doc.Plan[key]));
      const nodes = planNodes(rep.Plan);
      const { rows: [{ heap_bytes }] } = await db.query('SELECT pg_relation_size($1::regclass) AS heap_bytes', [table]);
      const row = [
        n, label, metadata.matching_rows, (Number(metadata.matching_rows) / n * 100).toFixed(4), warmups, repetitions,
        ms(middle), ms(median(planning)), ms(Math.min(...execution)), ms(Math.max(...execution)),
        planText(rep.Plan), nodes.find(node => node['Sort Method'])?.['Sort Method'], rep.Plan['Actual Rows'],
        nodes.find(node => 'Rows Removed by Filter' in node)?.['Rows Removed by Filter'],
        ...['Shared Hit Blocks', 'Shared Read Blocks', 'Temp Read Blocks', 'Temp Written Blocks'].map(rootMetric),
        heap_bytes, i === 0 ? 0 : metadata.index_bytes, metadata.block_size_bytes, metadata.shared_buffers,
        metadata.work_mem, version, metadata.postgres_version, process.version, `${process.platform}/${process.arch}`,
        cpus()[0]?.model, totalmem(), JSON.stringify(execution), JSON.stringify(planning), JSON.stringify(rep)
      ];
      assert.equal(row.length, columns.length);
      lines.push(row.map(csv).join(','));
      console.log(`${n} ${label}: execution=${ms(middle)} ms planning=${ms(median(planning))} ms range=${ms(Math.min(...execution))}–${ms(Math.max(...execution))} ms; ${planText(rep.Plan)}; shared hit/read=${rootMetric('Shared Hit Blocks')}/${rootMetric('Shared Read Blocks')}; matching=${metadata.matching_rows}; index=${i === 0 ? 0 : metadata.index_bytes} B`);
    }
  } finally {
    await db.close();
  }
}

writeFileSync(new URL('./feed-index-benchmark.csv', import.meta.url), `${lines.join('\n')}\n`);
