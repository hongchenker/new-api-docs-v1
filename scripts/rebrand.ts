/**
 * RealmAI 品牌替换脚本
 *
 * 背景：dev 分支是 RealmAI 品牌化站点，上游 main 会持续以 New API 品牌新增/重构文档。
 * 每次 `git merge main` 之后运行本脚本，把上游品牌统一替换为 RealmAI。
 *
 * 用法：
 *   bun scripts/rebrand.ts            # 执行替换
 *   bun scripts/rebrand.ts --dry-run  # 只统计命中，不写文件
 *
 * 替换规则与「故意不替换」清单见 `scripts/brand-rules.ts`（与 build-changelog.ts 共用）。
 */
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { applyBrandRules } from './brand-rules';

const ROOT = process.cwd();
const TARGET_DIRS = ['content', 'src'];
const TARGET_EXTENSIONS = new Set(['.mdx', '.md', '.ts', '.tsx', '.mjs', '.json']);
const IGNORED_DIRS = new Set(['node_modules', '.next', '.source', '.git', 'generated']);

interface FileResult {
  file: string;
  replacements: number;
  perRule: Map<string, number>;
}

async function collectFiles(dir: string, acc: string[] = []): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.isDirectory()) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      await collectFiles(full, acc);
      continue;
    }
    const dot = entry.name.lastIndexOf('.');
    if (dot === -1) continue;
    if (TARGET_EXTENSIONS.has(entry.name.slice(dot))) acc.push(full);
  }
  return acc;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const files: string[] = [];
  for (const dir of TARGET_DIRS) {
    const abs = join(ROOT, dir);
    try {
      await stat(abs);
    } catch {
      continue;
    }
    await collectFiles(abs, files);
  }

  const results: FileResult[] = [];
  const totals = new Map<string, number>();
  let changedFiles = 0;

  for (const file of files) {
    const original = await readFile(file, 'utf8');
    const { output, perRule } = applyBrandRules(original);
    if (original === output) continue;

    changedFiles += 1;
    let count = 0;
    for (const [label, hits] of perRule) {
      count += hits;
      totals.set(label, (totals.get(label) ?? 0) + hits);
    }
    results.push({ file: relative(ROOT, file), replacements: count, perRule });
    if (!dryRun) await writeFile(file, output, 'utf8');
  }

  console.log(`${dryRun ? '[dry-run] ' : ''}命中文件 ${changedFiles} 个`);
  for (const [label, hits] of [...totals].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${label}: ${hits}`);
  }
  if (changedFiles > 0) {
    console.log('受影响文件：');
    for (const item of results.sort((a, b) => b.replacements - a.replacements)) {
      console.log(`  ${item.replacements}\t${item.file}`);
    }
  }
  if (dryRun) console.log('未写入文件（--dry-run）');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
