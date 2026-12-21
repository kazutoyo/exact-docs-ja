import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const sidebarPath = resolve('./src/generated/sidebar.json');
const sidebar = existsSync(sidebarPath)
  ? JSON.parse(readFileSync(sidebarPath, 'utf8'))
  : [];

const contractGrammarPath = resolve('./src/grammars/exact-contract.tmLanguage.json');
const contractGrammar = existsSync(contractGrammarPath)
  ? JSON.parse(readFileSync(contractGrammarPath, 'utf8'))
  : null;

const site = process.env.SITE_URL || 'https://kazutoyo.github.io';
const base = process.env.BASE_PATH || '/exact-docs-ja';

export default defineConfig({
  site,
  base,
  integrations: [
    starlight({
      title: 'Exact ドキュメント（非公式日本語訳）',
      description: 'Exact 公式ドキュメント（exact.expo.dev/docs）の非公式日本語訳。毎日公式の差分に追従します。',
      defaultLocale: 'root',
      locales: {
        root: {
          label: '日本語',
          lang: 'ja',
        },
      },
      social: [
        { icon: 'github', label: 'expo/exact (公式)', href: 'https://github.com/expo/exact' },
        { icon: 'external', label: '公式ドキュメント', href: 'https://exact.expo.dev/docs' },
      ],
      customCss: ['./src/styles/custom.css'],
      head: [
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        },
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'stylesheet',
            href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
          },
        },
      ],
      components: {
        Banner: './src/components/UnofficialBanner.astro',
      },
      expressiveCode: {
        themes: ['github-dark', 'github-light'],
        styleOverrides: {
          borderRadius: '8px',
          borderColor: 'var(--sl-color-hairline-light)',
          codeBackground: ({ theme }) => (theme.type === 'dark' ? '#131416' : '#f9f9fb'),
          frames: {
            frameBoxShadowCssValue: 'none',
            editorTabBarBackground: ({ theme }) => (theme.type === 'dark' ? '#1c1d20' : '#f0f0f3'),
            terminalTitlebarBackground: ({ theme }) => (theme.type === 'dark' ? '#1c1d20' : '#f0f0f3'),
          },
        },
        shiki: {
          langs: contractGrammar
            ? [{ ...contractGrammar, name: 'contract', aliases: ['contract-test', 'forma'] }]
            : [],
        },
      },
      sidebar,
    }),
  ],
});
