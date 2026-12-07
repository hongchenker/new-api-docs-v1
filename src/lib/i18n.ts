import { defineI18n } from 'fumadocs-core/i18n';

export const i18n = defineI18n({
  defaultLanguage: 'zh',
  // 缺翻译时回退到英文，避免上游新增页面在中文站缺页
  fallbackLanguage: 'en',
  languages: ['en', 'zh', 'ja'],
  parser: 'dir',
});

export function getLocalePath(lang: string, path = ''): string {
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return cleanPath ? `/${lang}/${cleanPath}` : `/${lang}`;
}
