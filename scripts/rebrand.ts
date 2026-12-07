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
 * 故意不替换的内容（保持原样，避免破坏功能）：
 *   - **域名一律不自动替换**：上游文档里的 `www.newapi.ai`、`docs.newapi.pro` 等多是
 *     真实服务端点（插件市场数据源、安装统计上报、下载源），换成 realmai 域名会造成错误说明。
 *     站点自身的 canonical 域名在 `src/lib/metadata.ts` 手工维护。
 *   - `QuantumNous/new-api`、`new-api` 等仓库名与镜像/容器名
 *   - `newapi-admin`、`newapi-skills`、`newapi/<model>` 等命令、技能名与模型名
 *   - `your-newapi.example`、`<your-newapi-domain>` 等示例占位符
 *   - `newapi-visit.jpg` 等静态资源文件名
 *   - `tests/`、`openapi/generated/`、`.env` 等非站点文案文件
 */
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const TARGET_DIRS = ['content', 'src'];
const TARGET_EXTENSIONS = new Set(['.mdx', '.md', '.ts', '.tsx', '.mjs', '.json']);
const IGNORED_DIRS = new Set(['node_modules', '.next', '.source', '.git', 'generated']);

interface Rule {
  /** 规则说明，用于统计输出 */
  label: string;
  pattern: RegExp;
  replacement: string;
}

/**
 * 顺序敏感：长字符串与更具体的域名规则必须排在通用规则之前。
 */
const RULES: Rule[] = [
  // 0. 规范化：先收拢 "NewAPI API xxx" 这类重复尾巴，再统一改名
  {
    label: '规范化 NewAPI API → NewAPI',
    pattern: /NewAPI API(?![A-Za-z])/g,
    replacement: 'NewAPI',
  },
  {
    label: '修复 RealmAI API API → RealmAI API',
    pattern: /RealmAI API API(?![A-Za-z])/g,
    replacement: 'RealmAI API',
  },
  // 1. 品牌全称（先处理带后缀的组合，避免被 "New API" 规则拆开）
  {
    label: '品牌全称 New API Documentation',
    pattern: /New\s?API Documentation/g,
    replacement: 'RealmAI API Documentation',
  },
  {
    label: '品牌全称 New API 文档',
    pattern: /New\s?API 文档/g,
    replacement: 'RealmAI API 文档',
  },
  {
    label: '品牌全称 New API ドキュメント',
    pattern: /New\s?API ドキュメント/g,
    replacement: 'RealmAI API ドキュメント',
  },
  // 2. 品牌名（NewAPI 无空格写法在上游文档中大量存在）
  { label: '品牌名 NewAPI', pattern: /NewAPI(?![A-Za-z])/g, replacement: 'RealmAI API' },
  { label: '品牌名 New API', pattern: /New API(?![A-Za-z])/g, replacement: 'RealmAI API' },
];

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

function applyRules(text: string): { output: string; perRule: Map<string, number> } {
  const perRule = new Map<string, number>();
  let output = text;
  for (const rule of RULES) {
    let count = 0;
    output = output.replace(rule.pattern, () => {
      count += 1;
      return rule.replacement;
    });
    if (count > 0) perRule.set(rule.label, count);
  }
  return { output, perRule };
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
    const { output, perRule } = applyRules(original);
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
