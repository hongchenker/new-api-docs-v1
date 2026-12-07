import type { Metadata } from 'next';
import { getLocalePath, i18n } from './i18n';

// Set SITE_URL at build time to choose a different canonical documentation domain.
export function resolveSiteUrl(value = 'https://docs.realmai.cn'): URL {
  const url = new URL(value);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  ) {
    throw new Error(
      'SITE_URL must be an absolute HTTP(S) origin, e.g. https://docs.realmai.cn'
    );
  }
  return url;
}

export const baseUrl = resolveSiteUrl(process.env.SITE_URL || undefined);

export const siteMetadata: Record<
  string,
  { title: string; description: string }
> = {
  en: {
    title: 'RealmAI API Documentation',
    description:
      'Deploy RealmAI API, connect AI providers, and integrate a unified API. Find installation guides, channel and token configuration, API references, and Skills.',
  },
  zh: {
    title: 'RealmAI API 文档',
    description:
      'RealmAI API 官方文档：从 Docker 部署、模型渠道与令牌配置，到统一 AI 接口调用、任务插件和 Skills，快速搭建和使用你的 AI 网关。',
  },
  ja: {
    title: 'RealmAI API ドキュメント',
    description:
      'RealmAI API のデプロイ、AI プロバイダーの接続、統一 API の利用を解説。インストール、チャネルとトークンの設定、API リファレンス、Skills を紹介します。',
  },
};

const ogLocales: Record<string, string> = {
  en: 'en_US',
  zh: 'zh_CN',
  ja: 'ja_JP',
};

export function getLanguageAlternates(
  path: string,
  languages: string[] = i18n.languages
) {
  const alternates: Record<string, string> = {};
  for (const lang of languages) {
    alternates[lang] = new URL(getLocalePath(lang, path), baseUrl).href;
  }
  const defaultLang = languages.includes(i18n.defaultLanguage)
    ? i18n.defaultLanguage
    : languages[0];
  if (defaultLang) alternates['x-default'] = alternates[defaultLang];
  return alternates;
}

export function createPageMetadata({
  lang,
  path = '',
  title,
  description,
  languages = i18n.languages,
  image,
}: {
  lang: string;
  path?: string;
  title: string;
  description?: string;
  languages?: string[];
  image?: string;
}): Metadata {
  const url = new URL(getLocalePath(lang, path), baseUrl).href;
  return createMetadata({
    title,
    description,
    alternates: {
      canonical: url,
      languages: getLanguageAlternates(path, languages),
    },
    openGraph: {
      url,
      locale: ogLocales[lang],
      alternateLocale: languages
        .filter((item) => item !== lang)
        .map((item) => ogLocales[item]),
      ...(image
        ? { images: [{ url: image, width: 1200, height: 630, alt: title }] }
        : {}),
    },
    ...(image
      ? { twitter: { card: 'summary_large_image', images: image } }
      : {}),
  });
}

export function createMetadata(override: Metadata): Metadata {
  return {
    metadataBase: baseUrl,
    ...override,
    // favicon.ico has no margin, for browser tabs; the PNGs keep one because Google shows the
    // largest icon cropped to a circle. No SVG icon: browsers would pick it for tabs too.
    // Icons live under /assets/ (or are favicon.ico) so the i18n middleware leaves them alone.
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '48x48' },
        { url: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' },
      ],
      apple: { url: '/assets/apple-touch-icon.png', sizes: '180x180' },
    },
    openGraph: {
      title: override.title ?? undefined,
      description: override.description ?? undefined,
      images: '/assets/logo.png',
      siteName: 'RealmAI API',
      type: 'website',
      ...override.openGraph,
    },
    twitter: {
      card: 'summary',
      title: override.title ?? undefined,
      description: override.description ?? undefined,
      images: '/assets/logo.png',
      ...override.twitter,
    },
  };
}
