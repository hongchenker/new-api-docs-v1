/**
 * RealmAI 品牌替换规则（由 rebrand.ts 与 build-changelog.ts 共用）
 *
 * 背景：dev 分支是 RealmAI 品牌化站点，上游 main 会持续以 New API 品牌新增/重构文档，
 * 构建时的 prebuild 也会从上游 Releases 重新生成 changelog。两处都需要同一套规则，
 * 否则每次构建都会把上游品牌写回仓库。
 *
 * 故意不替换的内容（保持原样，避免破坏功能）：
 *   - **域名一律不自动替换**：上游文档里的 `www.newapi.ai`、`docs.newapi.pro` 等多是
 *     真实服务端点（插件市场数据源、安装统计上报、下载源），换成 realmai 域名会造成错误说明。
 *     站点自身的 canonical 域名在 `src/lib/metadata.ts` 手工维护。
 *   - `QuantumNous/new-api`、`new-api` 等仓库名与镜像/容器名
 *   - `newapi-admin`、`newapi-skills`、`newapi/<model>`、`models.providers.newapi` 等
 *     命令、技能名、模型名与配置键
 *   - `your-newapi.example`、`<your-newapi-domain>` 等示例占位符
 *   - `newapi-visit.jpg` 等静态资源文件名
 *   - `tests/`、`openapi/generated/`、`.env` 等非站点文案文件
 */

export interface Rule {
  /** 规则说明，用于统计输出 */
  label: string;
  pattern: RegExp;
  replacement: string;
}

/**
 * 顺序敏感：长字符串与更具体的域名规则必须排在通用规则之前。
 */
export const RULES: Rule[] = [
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
  {
    label: '品牌名 NewAPI',
    pattern: /NewAPI(?![A-Za-z])/g,
    replacement: 'RealmAI API',
  },
  {
    label: '品牌名 New API',
    pattern: /New API(?![A-Za-z])/g,
    replacement: 'RealmAI API',
  },
];

export function applyBrandRules(text: string): {
  output: string;
  perRule: Map<string, number>;
} {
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
