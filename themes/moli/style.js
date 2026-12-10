/* eslint-disable react/no-unknown-property */
import CONFIG from './config'
import { siteConfig } from '@/lib/config'
import { themeConsoleStyle } from '@/lib/themeConsoleStyle'
import { useEffect } from 'react'
/**
 * 此处样式只对当前主题生效
 * 此处不支持tailwindCSS的 @apply 语法
 * @returns
 */
const Style = () => {
  const bgColor = siteConfig('HEO_COLOR_BG', CONFIG.HEO_COLOR_BG, CONFIG)
  const bgDarkColor = siteConfig(
    'HEO_COLOR_BG_DARK',
    CONFIG.HEO_COLOR_BG_DARK,
    CONFIG
  )

  useEffect(() => {
    const rootStyle = document.documentElement.style
    const previous = ['--heo-color-bg', '--heo-color-bg-dark'].map(name => ({
      name,
      value: rootStyle.getPropertyValue(name),
      priority: rootStyle.getPropertyPriority(name)
    }))
    // Keep previews after closing the palette, but reset them on theme changes.
    return () => {
      previous.forEach(({ name, value, priority }) => {
        if (value) rootStyle.setProperty(name, value, priority)
        else rootStyle.removeProperty(name)
      })
    }
  }, [])

  return (
    <style jsx global>{`
      #theme-heo {
        --heo-color-primary: #4f65f0;
        --heo-color-primary-hover: #4f46e5;
        --heo-color-primary-text: #ffffff;
        --heo-color-accent: #ca8a04;
        --heo-color-bg: ${bgColor};
        --heo-color-bg-dark: ${bgDarkColor};
        --heo-color-card: #ffffff;
        --heo-color-card-dark: #1e1e1e;
        --heo-color-card-muted: #f1f3f8;
        --heo-color-border: #4f46e5;
        --heo-color-border-dark: #ca8a04;
        --heo-color-text-light: #000000;
        --heo-color-text-secondary-light: #4b5563;
        --heo-color-text-dark: #f3f4f6;
        --heo-color-text-secondary-dark: #d1d5db;
        --heo-color-text: var(--heo-color-text-light);
        --heo-color-text-secondary: var(--heo-color-text-secondary-light);
        background-color: var(--heo-color-bg);
        color: var(--heo-color-text);
      }

      .dark #theme-heo {
        --heo-color-text: var(--heo-color-text-dark);
        --heo-color-text-secondary: var(--heo-color-text-secondary-dark);
        background-color: var(--heo-color-bg-dark);
      }

      html:not(.dark) #theme-heo .bg-white {
        background-color: var(--heo-color-card);
      }

      .dark #theme-heo .dark\:bg-\[\#18171d\] {
        background-color: var(--heo-color-bg-dark);
      }

      .dark #theme-heo .dark\:bg-\[\#1e1e1e\] {
        background-color: var(--heo-color-card-dark);
      }

      #theme-heo .bg-\[\#4f65f0\] {
        background-color: var(--heo-color-primary);
      }

      #theme-heo .bg-\[\#f1f3f8\] {
        background-color: var(--heo-color-card-muted);
      }

      #theme-heo .bg-indigo-600,
      #theme-heo .hover\:bg-indigo-600:hover {
        background-color: var(--heo-color-primary-hover);
      }

      .dark #theme-heo .dark\:bg-yellow-600,
      .dark #theme-heo .dark\:hover\:bg-yellow-600:hover {
        background-color: var(--heo-color-accent);
      }

      #theme-heo .text-white {
        color: var(--heo-color-primary-text);
      }

      html:not(.dark) #theme-heo .text-black {
        color: var(--heo-color-text);
      }

      html:not(.dark) #theme-heo .text-gray-600 {
        color: var(--heo-color-text-secondary);
      }

      #theme-heo .hover\:text-indigo-600:hover,
      #theme-heo .group:hover .group-hover\:text-indigo-600 {
        color: var(--heo-color-primary-hover);
      }

      #theme-heo .hover\:border-indigo-600:hover {
        border-color: var(--heo-color-border);
      }

      .dark #theme-heo .dark\:hover\:border-yellow-600:hover {
        border-color: var(--heo-color-border-dark);
      }

      .dark #theme-heo #notion-article .notion-external-block,
      #theme-heo.dark #notion-article .notion-external-block {
        background: var(--heo-color-card-dark) !important;
        border-color: var(--heo-color-border-dark) !important;
      }

      .dark #theme-heo #notion-article .notion-external-title,
      #theme-heo.dark #notion-article .notion-external-title {
        color: var(--heo-color-text-dark) !important;
      }

      .dark #theme-heo #notion-article .notion-external-subtitle,
      .dark #theme-heo #notion-article .notion-external-block-desc,
      #theme-heo.dark #notion-article .notion-external-subtitle,
      #theme-heo.dark #notion-article .notion-external-block-desc {
        color: var(--heo-color-text-secondary-dark) !important;
      }


      /* —— MOLI：专属页面（装备、说说、友链、相册）和首页说说条 —— */
      #theme-heo .moli-card {
        background: var(--heo-color-card);
        border: 1px solid #e3e8f7;
        border-radius: 1rem;
        box-shadow: 0 8px 16px -4px rgba(44, 45, 48, 0.05);
      }
      .dark #theme-heo .moli-card {
        background: var(--heo-color-card-dark);
        border-color: #3d3d3f;
      }
      #theme-heo .moli-card-hover {
        transition: border-color 0.3s, box-shadow 0.3s;
      }
      #theme-heo .moli-card-hover:hover {
        border-color: var(--heo-color-primary);
        box-shadow: 0 8px 16px -4px color-mix(in srgb, var(--heo-color-primary) 25%, transparent);
      }
      .dark #theme-heo .moli-card-hover:hover {
        border-color: var(--heo-color-accent);
        box-shadow: none;
      }

      #theme-heo .moli-banner {
        background:
          radial-gradient(circle at 85% 15%, rgba(255, 255, 255, 0.28), transparent 45%),
          radial-gradient(circle at 10% 110%, rgba(255, 255, 255, 0.18), transparent 40%),
          linear-gradient(135deg, var(--heo-color-primary), var(--heo-color-primary-hover));
      }
      .dark #theme-heo .moli-banner {
        background:
          radial-gradient(circle at 85% 15%, rgba(255, 255, 255, 0.12), transparent 45%),
          linear-gradient(
            135deg,
            color-mix(in srgb, var(--heo-color-primary) 55%, #000),
            color-mix(in srgb, var(--heo-color-primary-hover) 40%, #000)
          );
      }
      #theme-heo .moli-banner.has-cover::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0.1));
      }
      #theme-heo .moli-banner-images {
        gap: 1.25rem;
        padding-right: 0.5rem;
      }
      #theme-heo .moli-banner-image {
        width: 9rem;
        height: 9rem;
        border-radius: 1.5rem;
        overflow: hidden;
        background: #f4f5f7;
        box-shadow: 0 16px 30px -12px rgba(0, 0, 0, 0.4);
        transition: transform 0.4s cubic-bezier(0.22, 0.61, 0.36, 1);
      }
      #theme-heo .moli-banner-image:nth-child(1) { transform: rotate(-6deg) translateY(8px); }
      #theme-heo .moli-banner-image:nth-child(2) { transform: rotate(4deg) translateY(-10px); }
      #theme-heo .moli-banner-image:nth-child(3) { transform: rotate(-3deg) translateY(6px); }
      #theme-heo .moli-banner:hover .moli-banner-image { transform: none; }
      #theme-heo .moli-banner-avatar {
        display: block;
        width: 2.5rem;
        height: 2.5rem;
        border-radius: 999px;
        border: 2px solid rgba(255, 255, 255, 0.75);
        overflow: hidden;
        transition: transform 0.2s;
      }
      #theme-heo .moli-banner-avatar:hover { transform: translateY(-2px) scale(1.1); }

      #theme-heo .moli-pill-button {
        display: inline-flex;
        align-items: center;
        padding: 0.35rem 1rem;
        border-radius: 999px;
        background: var(--heo-color-card-muted);
        font-size: 0.875rem;
        font-weight: 600;
        transition: background-color 0.3s, color 0.3s;
      }
      .dark #theme-heo .moli-pill-button { background: #2c2c2e; }
      #theme-heo .moli-pill-button:hover {
        background: var(--heo-color-primary);
        color: #fff;
      }
      .dark #theme-heo .moli-pill-button:hover { background: var(--heo-color-accent); color: #1c1917; }

      #theme-heo .moli-divider {
        border-top: 1px dashed #e3e8f7;
      }
      .dark #theme-heo .moli-divider { border-color: #3d3d3f; }
      #theme-heo .moli-notes .notion-page {
        padding-top: 0 !important;
        padding-bottom: 0 !important;
      }
      #theme-heo .moli-notes .notion-page > :first-child { margin-top: 0 !important; }

      #theme-heo .moli-essay-images img {
        border-radius: 0.75rem !important;
      }

      /* 装备页：左边分类，右边方形卡片墙；产品图是透明背景，完整放在卡片中间 */
      #theme-heo .moli-shelf {
        --moli-shelf-muted: #636a76;
        display: grid;
        grid-template-columns: 12rem minmax(0, 1fr);
        gap: 3rem;
        padding-top: 1.5rem;
      }
      .dark #theme-heo .moli-shelf { --moli-shelf-muted: #9ca3af; }
      #theme-heo .moli-shelf-side {
        position: sticky;
        top: 6rem;
        align-self: start;
        display: grid;
        gap: 1.5rem;
      }
      #theme-heo .moli-shelf-heading h1 {
        font-size: 1.75rem;
        font-weight: 800;
        line-height: 1.2;
      }
      #theme-heo .moli-shelf-heading p {
        margin-top: 0.35rem;
        font-size: 0.875rem;
        color: var(--moli-shelf-muted);
      }
      #theme-heo .moli-shelf-options {
        display: grid;
        justify-items: start;
        gap: 0.125rem;
      }
      #theme-heo .moli-shelf-options button {
        padding: 0.25rem 0;
        font-size: 0.9375rem;
        color: var(--moli-shelf-muted);
        text-align: left;
        transition: color 0.2s;
      }
      #theme-heo .moli-shelf-options button:hover,
      #theme-heo .moli-shelf-options button[aria-pressed='true'] { color: var(--heo-color-text); }
      #theme-heo .moli-shelf-options button[aria-pressed='true'] { font-weight: 600; }
      #theme-heo .moli-shelf-options button:focus-visible,
      #theme-heo .moli-shelf-close:focus-visible {
        outline: 2px solid var(--heo-color-primary);
        outline-offset: 3px;
        border-radius: 0.375rem;
      }
      .dark #theme-heo .moli-shelf-options button:focus-visible,
      .dark #theme-heo .moli-shelf-close:focus-visible { outline-color: var(--heo-color-accent); }
      #theme-heo .moli-shelf-close:focus-visible { border-radius: 999px; }
      #theme-heo .moli-shelf-sort { display: grid; gap: 0.5rem; }
      #theme-heo .moli-shelf-label {
        font-size: 0.8125rem;
        color: var(--moli-shelf-muted);
      }

      #theme-heo .moli-shelf-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 2rem 1.25rem;
      }
      #theme-heo .moli-shelf-card {
        display: grid;
        align-content: start;
        width: 100%;
        text-align: left;
        cursor: pointer;
      }
      #theme-heo .moli-shelf-card:focus-visible { outline: none; }
      #theme-heo .moli-shelf-tile {
        position: relative;
        display: block;
        aspect-ratio: 1 / 1;
        margin-bottom: 0.875rem;
        border-radius: 1rem;
        background: var(--heo-color-card);
        box-shadow: 0 0 0 1px rgba(44, 45, 48, 0.06), 0 4px 12px -8px rgba(44, 45, 48, 0.12);
        transition: box-shadow 0.3s, transform 0.3s;
      }
      .dark #theme-heo .moli-shelf-tile {
        background: #232327;
        box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.07);
      }
      #theme-heo .moli-shelf-tile img {
        position: absolute;
        inset: 0;
        margin: auto;
        width: 78%;
        height: 68%;
        object-fit: contain;
        filter: drop-shadow(0 10px 12px rgba(30, 35, 60, 0.12));
        transition: transform 0.4s cubic-bezier(0.22, 0.61, 0.36, 1);
      }
      .dark #theme-heo .moli-shelf-tile img { filter: drop-shadow(0 10px 14px rgba(0, 0, 0, 0.45)); }
      /* 图片还没加载完时不显示全站通用的灰色占位块，卡片本身就是占位 */
      #theme-heo .moli-shelf-tile img.lazy-image-placeholder {
        background: none;
        animation: none;
        filter: none;
      }
      @media (hover: hover) {
        #theme-heo .moli-shelf-card:hover .moli-shelf-tile {
          transform: translateY(-3px);
          box-shadow: 0 0 0 1px rgba(44, 45, 48, 0.06), 0 16px 28px -16px rgba(44, 45, 48, 0.25);
        }
        .dark #theme-heo .moli-shelf-card:hover .moli-shelf-tile {
          box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14), 0 16px 28px -16px rgba(0, 0, 0, 0.6);
        }
        #theme-heo .moli-shelf-card:hover .moli-shelf-tile img { transform: scale(1.04); }
      }
      /* 键盘选中的卡片：圆角描边画在卡片上，放在悬停样式后面，悬停时也看得到 */
      #theme-heo .moli-shelf-card:focus-visible .moli-shelf-tile {
        box-shadow: 0 0 0 2px var(--heo-color-primary);
      }
      .dark #theme-heo .moli-shelf-card:focus-visible .moli-shelf-tile {
        box-shadow: 0 0 0 2px var(--heo-color-accent);
      }
      #theme-heo .moli-shelf-brand {
        font-size: 0.875rem;
        font-weight: 500;
        line-height: 1.5;
      }
      #theme-heo .moli-shelf-line {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 0.75rem;
        min-width: 0;
        font-size: 0.875rem;
        line-height: 1.5;
        color: var(--moli-shelf-muted);
      }
      #theme-heo .moli-shelf-name {
        min-width: 0;
        overflow: hidden;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }
      #theme-heo .moli-shelf-price {
        flex: none;
        font-variant-numeric: tabular-nums;
      }
      #theme-heo .moli-shelf-enter { animation: moli-fade-in 0.2s ease-out both; }

      /* 每张卡至少 250 像素宽才排 4 列，和参考站的卡片大小相当 */
      @media (min-width: 1336px) {
        #theme-heo .moli-shelf-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      }
      @media (max-width: 1023px) {
        #theme-heo .moli-shelf { grid-template-columns: 10rem minmax(0, 1fr); gap: 2rem; }
        #theme-heo .moli-shelf-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 767px) {
        #theme-heo .moli-shelf { grid-template-columns: minmax(0, 1fr); gap: 1rem; padding-top: 0.5rem; }
        #theme-heo .moli-shelf-side { position: static; gap: 0.5rem; }
        #theme-heo .moli-shelf-heading { display: flex; align-items: baseline; gap: 0.75rem; }
        #theme-heo .moli-shelf-heading p { margin-top: 0; }
        #theme-heo .moli-shelf-options {
          display: flex;
          gap: 1.25rem;
          overflow-x: auto;
          scrollbar-width: none;
          margin-inline: -1.25rem;
          padding-inline: 1.25rem;
        }
        #theme-heo .moli-shelf-options::-webkit-scrollbar { display: none; }
        #theme-heo .moli-shelf-options button { flex: none; padding: 0.625rem 0; white-space: nowrap; }
        #theme-heo .moli-shelf-sort { display: none; }
        #theme-heo .moli-shelf-grid { gap: 1.5rem 0.75rem; }
        #theme-heo .moli-shelf-tile { border-radius: 0.875rem; margin-bottom: 0.625rem; }
        /* 手机上卡片窄，名称和价格分两行，名称最多两行 */
        #theme-heo .moli-shelf-line { display: grid; gap: 0.125rem; }
      }

      /* 装备页底部的说明文字：一行淡色小字，不再套大卡片 */
      #theme-heo #moli-equipment .moli-notes {
        margin-top: 3rem;
        padding: 1.25rem 0 0;
        border: 0;
        border-top: 1px solid rgba(125, 130, 150, 0.18);
        border-radius: 0;
        background: none;
        box-shadow: none;
        color: var(--moli-shelf-muted);
      }
      #theme-heo #moli-equipment .moli-notes .notion,
      #theme-heo #moli-equipment .moli-notes .notion-text {
        font-size: 0.875rem;
        color: inherit;
      }

      /* 装备详情弹窗：原生 dialog 撑满屏幕，里面放遮罩和面板 */
      #theme-heo .moli-shelf-dialog {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        max-width: none;
        max-height: none;
        margin: 0;
        padding: 1rem;
        border: 0;
        background: transparent;
        color: inherit;
        overflow: hidden;
      }
      #theme-heo .moli-shelf-dialog[open] {
        display: grid;
        place-items: center;
      }
      #theme-heo .moli-shelf-dialog::backdrop { background: transparent; }
      #theme-heo .moli-shelf-scrim {
        position: absolute;
        inset: 0;
        background: rgba(12, 14, 24, 0.45);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        animation: moli-fade-in 0.2s both;
      }
      #theme-heo .moli-shelf-panel {
        position: relative;
        display: flex;
        flex-direction: column;
        width: min(52rem, 100%);
        max-height: 100%;
        overflow: hidden;
        border-radius: 1.5rem;
        background: var(--heo-color-card);
        color: var(--heo-color-text);
        box-shadow: 0 40px 90px -30px rgba(0, 0, 0, 0.5);
        animation: moli-shelf-pop 0.3s cubic-bezier(0.22, 0.61, 0.36, 1) both;
      }
      .dark #theme-heo .moli-shelf-panel { background: var(--heo-color-card-dark); }
      #theme-heo .moli-shelf-panel-scroll {
        display: grid;
        grid-template-columns: 1.1fr 1fr;
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
      }
      #theme-heo .moli-shelf-panel-media {
        position: relative;
        aspect-ratio: 1 / 1;
        background: var(--heo-color-card-muted);
      }
      .dark #theme-heo .moli-shelf-panel-media { background: #2a2a2d; }
      #theme-heo .moli-shelf-panel-media img {
        position: absolute;
        inset: 0;
        margin: auto;
        width: 78%;
        height: 70%;
        object-fit: contain;
        filter: drop-shadow(0 16px 18px rgba(30, 35, 60, 0.16));
      }
      #theme-heo .moli-shelf-panel-body {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 0.875rem;
        min-width: 0;
        padding: 2.25rem 2rem;
      }
      #theme-heo .moli-shelf-panel-brand {
        font-size: 0.875rem;
        font-weight: 600;
        color: var(--heo-color-text-secondary);
      }
      #theme-heo .moli-shelf-panel-price {
        margin-top: -0.25rem;
        font-size: 1.125rem;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      #theme-heo .moli-shelf-panel-body h2 {
        font-size: 1.75rem;
        font-weight: 800;
        line-height: 1.25;
      }
      #theme-heo .moli-shelf-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
      }
      #theme-heo .moli-shelf-chips li {
        padding: 0.25rem 0.7rem;
        border-radius: 999px;
        font-size: 0.8125rem;
        background: var(--heo-color-card-muted);
        color: var(--heo-color-text-secondary);
      }
      .dark #theme-heo .moli-shelf-chips li { background: #2c2c2e; }
      #theme-heo .moli-shelf-desc {
        font-size: 0.9375rem;
        line-height: 1.85;
        color: var(--heo-color-text-secondary);
      }
      #theme-heo .moli-shelf-close {
        position: absolute;
        top: 0.75rem;
        right: 0.75rem;
        display: grid;
        place-items: center;
        width: 2.25rem;
        height: 2.25rem;
        border-radius: 999px;
        background: rgba(44, 45, 48, 0.05);
        color: var(--heo-color-text-secondary);
        transition: background-color 0.2s;
      }
      .dark #theme-heo .moli-shelf-close { background: rgba(255, 255, 255, 0.08); }
      #theme-heo .moli-shelf-close:hover { background: rgba(44, 45, 48, 0.1); }
      .dark #theme-heo .moli-shelf-close:hover { background: rgba(255, 255, 255, 0.14); }
      @keyframes moli-shelf-pop {
        from { opacity: 0.4; transform: translateY(14px) scale(0.98); }
        to { opacity: 1; transform: none; }
      }
      @keyframes moli-shelf-sheet {
        from { transform: translateY(100%); }
        to { transform: none; }
      }
      @keyframes moli-fade-in { from { opacity: 0; } to { opacity: 1; } }
      @media (max-width: 640px) {
        #theme-heo .moli-shelf-dialog[open] { place-items: end stretch; padding: 0; }
        #theme-heo .moli-shelf-panel {
          width: 100%;
          max-height: 92%;
          border-radius: 1.5rem 1.5rem 0 0;
          animation-name: moli-shelf-sheet;
          animation-duration: 0.32s;
        }
        #theme-heo .moli-shelf-panel-scroll {
          grid-template-columns: minmax(0, 1fr);
          padding-bottom: env(safe-area-inset-bottom, 0px);
        }
        #theme-heo .moli-shelf-panel-media { aspect-ratio: auto; height: clamp(11rem, 32dvh, 15rem); }
        #theme-heo .moli-shelf-panel-body { padding: 1.5rem 1.25rem 2rem; }
        #theme-heo .moli-shelf-panel-body h2 { font-size: 1.5rem; }
        #theme-heo .moli-shelf-close { width: 2.75rem; height: 2.75rem; }
      }
      @media (prefers-reduced-motion: reduce) {
        #theme-heo .moli-shelf-enter,
        #theme-heo .moli-shelf-panel,
        #theme-heo .moli-shelf-scrim { animation: none; }
        #theme-heo .moli-shelf-tile,
        #theme-heo .moli-shelf-tile img { transition: none; }
        #theme-heo .moli-shelf-card:hover .moli-shelf-tile,
        #theme-heo .moli-shelf-card:hover .moli-shelf-tile img { transform: none; }
      }

      #theme-heo .moli-link-card {
        transition: background-color 0.3s, border-color 0.3s, color 0.3s, transform 0.3s;
      }
      #theme-heo .moli-link-card:hover {
        background: var(--heo-color-primary);
        border-color: var(--heo-color-primary);
        color: #fff;
        transform: translateY(-2px);
      }
      .dark #theme-heo .moli-link-card:hover {
        background: var(--heo-color-accent);
        border-color: var(--heo-color-accent);
      }
      #theme-heo .moli-link-desc {
        color: var(--heo-color-text-secondary);
        transition: color 0.3s;
      }
      #theme-heo .moli-link-card:hover .moli-link-desc { color: rgba(255, 255, 255, 0.85); }
      #theme-heo .moli-link-avatar {
        width: 3.5rem;
        height: 3.5rem;
        transition: transform 0.3s;
      }
      #theme-heo .moli-link-card:hover .moli-link-avatar { transform: scale(1.08); }

      /* 相册（参考 Sooty 图库）：近黑面板、胶囊工具条、弹出小面板、右侧信息面板；
         照片位置用 transform，筛选、调大小、换布局时带弹性移动 */
      #theme-heo .moli-gallery-head {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 0.25rem 0.75rem;
        padding-top: 1.5rem;
        margin-bottom: 1rem;
      }
      #theme-heo .moli-gallery-head h1 { font-size: 1.75rem; font-weight: 800; line-height: 1.2; }
      #theme-heo .moli-gallery-head p {
        font-size: 0.875rem;
        color: var(--heo-color-text-secondary);
        opacity: 0.8;
      }
      /* 颜色跟着网站的白天 / 黑夜模式：白天是浅色面板，黑夜是 Sooty 的近黑配色 */
      #theme-heo .moli-gallery {
        --g-bg: #ffffff;
        --g-pill: #f4f4f6;
        --g-line: rgba(15, 23, 42, 0.1);
        --g-field: #f2f2f4;
        --g-field-hover: #e8e8ec;
        --g-chip: #ececef;
        --g-hover: rgba(0, 0, 0, 0.05);
        --g-active: rgba(0, 0, 0, 0.08);
        --g-seg: #ffffff;
        --g-text: #18181b;
        --g-dim: #626873;
        --g-icon: rgba(0, 0, 0, 0.62);
        --g-pop: rgba(255, 255, 255, 0.97);
        --g-pop-shadow: 0 24px 48px -16px rgba(20, 24, 40, 0.25);
        --g-tile: #ededf0;
        --g-ring: #18181b;
        --g-ring-soft: rgba(24, 24, 27, 0.3);
        --g-track: rgba(0, 0, 0, 0.15);
        --g-thumb-shadow: 0 1px 3px rgba(15, 23, 42, 0.2), 0 0 0 1px rgba(15, 23, 42, 0.12);
        --g-glow: 0;
        --g-hist: #f2f2f4;
        --g-warn: #b7791f;
        --g-toast-bg: #18181b;
        --g-toast-fg: #ffffff;
        --g-shadow: 0 30px 60px -30px rgba(15, 18, 40, 0.2), inset 0 0 0 1px rgba(0, 0, 0, 0.06);
        --g-spring: cubic-bezier(0.2, 0.9, 0.25, 1.12);
        position: relative;
        padding: 0.75rem;
        border-radius: 1.25rem;
        background: var(--g-bg);
        color: var(--g-text);
        box-shadow: var(--g-shadow);
      }
      .dark #theme-heo .moli-gallery {
        --g-bg: #0a0a0a;
        --g-pill: #060606;
        --g-line: rgba(255, 255, 255, 0.14);
        --g-field: #161616;
        --g-field-hover: #202022;
        --g-chip: #232325;
        --g-hover: rgba(255, 255, 255, 0.08);
        --g-active: rgba(255, 255, 255, 0.14);
        --g-seg: rgba(255, 255, 255, 0.14);
        --g-text: #ededef;
        --g-dim: rgba(255, 255, 255, 0.5);
        --g-icon: rgba(255, 255, 255, 0.72);
        --g-pop: rgba(22, 22, 24, 0.92);
        --g-pop-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.7);
        --g-tile: #18181a;
        --g-ring: #ffffff;
        --g-ring-soft: rgba(255, 255, 255, 0.35);
        --g-track: rgba(255, 255, 255, 0.18);
        --g-thumb-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
        --g-glow: 0.7;
        --g-hist: #151515;
        --g-warn: #f5c46b;
        --g-toast-bg: #ffffff;
        --g-toast-fg: #111111;
        --g-shadow: 0 30px 60px -30px rgba(15, 18, 40, 0.5), inset 0 0 0 1px rgba(255, 255, 255, 0.06);
      }
      #theme-heo .moli-gallery button { color: inherit; }
      /* 键盘操作时的焦点框 */
      #theme-heo .moli-gallery :is(button, a, input[type='range']):focus-visible {
        outline: 2px solid var(--g-ring);
        outline-offset: 2px;
      }
      #theme-heo .moli-pop button:focus-visible { outline-offset: -2px; }
      /* 全站的鼠标跟随彩点会落在照片上，相册页不放 */
      html:has(#moli-album) #vixcityCanvas { display: none !important; }

      /* 工具条：两组胶囊，底边一道很淡的彩色光 */
      #theme-heo .moli-toolbar {
        position: relative;
        z-index: 5;
        display: flex;
        align-items: center;
        gap: 0.6rem;
        padding-bottom: 0.75rem;
      }
      #theme-heo .moli-tool-pill {
        position: relative;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        height: 2.5rem;
        padding: 0 0.5rem 0 0.9rem;
        border-radius: 999px;
        background: var(--g-pill);
        box-shadow: inset 0 0 0 1px var(--g-line);
      }
      #theme-heo .moli-tool-pill::after {
        content: '';
        position: absolute;
        left: 18%;
        right: 18%;
        bottom: -1px;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(255, 150, 80, 0.55), rgba(120, 140, 255, 0.55), transparent);
        opacity: var(--g-glow);
        pointer-events: none;
      }
      #theme-heo .moli-tool-pill.is-search:focus-within { box-shadow: inset 0 0 0 1.5px var(--g-ring-soft); }
      #theme-heo .moli-tool-pill.is-search { flex: 1 1 auto; min-width: 0; max-width: 26rem; }
      #theme-heo .moli-tool-pill.is-tools { margin-left: auto; padding: 0 0.35rem; gap: 0.15rem; }
      #theme-heo .moli-tool-count {
        flex: none;
        display: flex;
        align-items: baseline;
        gap: 0.45rem;
        font-size: 0.875rem;
        color: var(--g-dim);
        font-variant-numeric: tabular-nums;
      }
      #theme-heo .moli-tool-count b {
        max-width: 8rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--g-text);
        font-weight: 700;
      }
      #theme-heo .moli-tool-divider { flex: none; width: 1px; height: 1.1rem; background: var(--g-line); }
      #theme-heo .moli-tool-pill.is-search > i { flex: none; font-size: 0.8rem; color: var(--g-dim); }
      #theme-heo .moli-tool-pill input {
        flex: 1 1 auto;
        min-width: 0;
        height: 100%;
        border: 0;
        outline: 0;
        background: transparent;
        color: var(--g-text);
        font-size: 0.875rem;
      }
      #theme-heo .moli-tool-pill input::placeholder { color: var(--g-dim); }
      #theme-heo .moli-tool-pill input::-webkit-search-cancel-button { display: none; }
      #theme-heo .moli-tool-clear,
      #theme-heo .moli-tool-btn,
      #theme-heo .moli-tool-panel {
        flex: none;
        display: grid;
        place-items: center;
        width: 2rem;
        height: 2rem;
        border-radius: 999px;
        color: var(--g-icon);
        transition: background-color 0.2s, color 0.2s, transform 0.2s var(--g-spring);
      }
      #theme-heo .moli-tool-clear { width: 1.6rem; height: 1.6rem; font-size: 0.75rem; }
      #theme-heo .moli-tool-btn:hover,
      #theme-heo .moli-tool-clear:hover,
      #theme-heo .moli-tool-panel:hover { background: var(--g-hover); color: var(--g-text); }
      #theme-heo .moli-tool-btn:active,
      #theme-heo .moli-tool-panel:active { transform: scale(0.9); }
      #theme-heo .moli-tool-btn.is-open { background: var(--g-active); color: var(--g-text); }
      #theme-heo .moli-tool-btn.is-active { color: var(--g-text); }
      #theme-heo .moli-tool-btn.is-active::after {
        content: '';
        position: absolute;
        margin: 1.35rem 0 0 1.35rem;
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: #ff9a5c;
      }
      #theme-heo .moli-tool { position: relative; }
      #theme-heo .moli-tool-panel {
        width: 2.5rem;
        height: 2.5rem;
        background: var(--g-pill);
        box-shadow: inset 0 0 0 1px var(--g-line);
      }
      #theme-heo .moli-tool-panel.is-active { background: var(--g-active); color: var(--g-text); }

      /* 弹出小面板：从按钮下方弹性展开 */
      #theme-heo .moli-pop {
        position: absolute;
        top: calc(100% + 0.6rem);
        right: -0.35rem;
        z-index: 10;
        display: grid;
        gap: 0.6rem;
        width: 17.5rem;
        padding: 0.75rem;
        border-radius: 1rem;
        background: var(--g-pop);
        backdrop-filter: blur(18px) saturate(1.4);
        -webkit-backdrop-filter: blur(18px) saturate(1.4);
        box-shadow: 0 0 0 1px var(--g-line), var(--g-pop-shadow);
        transform-origin: top right;
        animation: moli-pop-in 0.32s var(--g-spring) both;
      }
      @keyframes moli-pop-in {
        from { opacity: 0; transform: translateY(-6px) scale(0.92); filter: blur(4px); }
        to { opacity: 1; transform: none; filter: none; }
      }
      #theme-heo .moli-pop-title { font-size: 0.75rem; color: var(--g-dim); }
      #theme-heo .moli-pop-note { font-size: 0.8125rem; color: var(--g-dim); }
      #theme-heo .moli-pop-colors { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.35rem; }
      #theme-heo .moli-pop-colors button {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.4rem 0.45rem;
        border-radius: 0.6rem;
        font-size: 0.8125rem;
        transition: background-color 0.2s;
      }
      #theme-heo .moli-pop-colors button:hover:not(:disabled) { background: var(--g-hover); }
      #theme-heo .moli-pop-colors span { white-space: nowrap; }
      #theme-heo .moli-pop-colors button:disabled { opacity: 0.35; cursor: not-allowed; }
      #theme-heo .moli-pop-colors button:disabled i { filter: grayscale(1); }
      #theme-heo .moli-pop-colors em {
        margin-left: auto;
        font-style: normal;
        font-size: 0.72rem;
        color: var(--g-dim);
        font-variant-numeric: tabular-nums;
      }
      #theme-heo .moli-pop-colors button[aria-pressed='true'] { background: var(--g-active); }
      #theme-heo .moli-pop-colors i {
        flex: none;
        width: 0.9rem;
        height: 0.9rem;
        border-radius: 50%;
        box-shadow: inset 0 0 0 1px var(--g-line);
      }
      #theme-heo .moli-pop-list { display: grid; gap: 0.1rem; max-height: 16rem; overflow-y: auto; }
      #theme-heo .moli-pop-list button {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        padding: 0.45rem 0.55rem;
        border-radius: 0.6rem;
        font-size: 0.8125rem;
        text-align: left;
        transition: background-color 0.2s;
      }
      #theme-heo .moli-pop-list button:hover { background: var(--g-hover); }
      #theme-heo .moli-pop-list button[aria-pressed='true'] { background: var(--g-active); }
      #theme-heo .moli-pop-list button > i { width: 1rem; font-size: 0.75rem; color: var(--g-dim); }
      #theme-heo .moli-pop-list button > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      #theme-heo .moli-pop-list small { font-size: 0.7rem; color: var(--g-dim); }
      #theme-heo .moli-pop-list em { font-style: normal; font-size: 0.75rem; color: var(--g-dim); font-variant-numeric: tabular-nums; }
      #theme-heo .moli-pop-list .fa-check { color: var(--g-text); font-size: 0.7rem; }
      #theme-heo .moli-pop-segment {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0.2rem;
        padding: 0.2rem;
        border-radius: 0.7rem;
        background: var(--g-field);
      }
      #theme-heo .moli-pop-segment button {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.4rem;
        padding: 0.4rem 0;
        border-radius: 0.55rem;
        font-size: 0.8125rem;
        color: var(--g-dim);
        transition: background-color 0.2s, color 0.2s;
      }
      #theme-heo .moli-pop-segment button[aria-pressed='true'] {
        background: var(--g-seg);
        color: var(--g-text);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);
      }
      #theme-heo .moli-pop-slider {
        display: flex;
        align-items: center;
        gap: 0.35rem;
        font-size: 0.8125rem;
      }
      #theme-heo .moli-pop-slider span { width: 2.2rem; color: var(--g-dim); }
      #theme-heo .moli-pop-slider button {
        flex: none;
        display: grid;
        place-items: center;
        width: 1.6rem;
        height: 1.6rem;
        border-radius: 50%;
        font-size: 0.6rem;
        color: var(--g-dim);
        transition: background-color 0.2s, color 0.2s;
      }
      #theme-heo .moli-pop-slider button:hover:not(:disabled) { background: var(--g-hover); color: var(--g-text); }
      #theme-heo .moli-pop-slider button:disabled { opacity: 0.35; }
      #theme-heo .moli-gallery input[type='range'] {
        -webkit-appearance: none;
        appearance: none;
        flex: 1;
        height: 4px;
        border-radius: 999px;
        background: var(--g-track);
        cursor: pointer;
      }
      #theme-heo .moli-gallery input[type='range']::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #fff;
        box-shadow: var(--g-thumb-shadow);
        transition: transform 0.2s var(--g-spring);
      }
      #theme-heo .moli-gallery input[type='range']:active::-webkit-slider-thumb { transform: scale(1.25); }
      #theme-heo .moli-gallery input[type='range']::-moz-range-thumb {
        width: 14px;
        height: 14px;
        border: 0;
        border-radius: 50%;
        background: #fff;
        box-shadow: var(--g-thumb-shadow);
      }

      /* 筛选条件小标签 */
      #theme-heo .moli-gallery-chips {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.4rem 0.6rem;
        padding: 0 0.25rem 0.75rem;
        font-size: 0.8125rem;
        color: var(--g-dim);
      }
      #theme-heo .moli-gallery-chips button {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.25rem 0.6rem;
        border-radius: 999px;
        background: var(--g-field);
        color: var(--g-text);
        animation: moli-pop-in 0.3s var(--g-spring) both;
        transition: background-color 0.2s;
      }
      #theme-heo .moli-gallery-chips button:hover { background: var(--g-active); }
      #theme-heo .moli-gallery-chips button i:first-child { font-size: 0.7rem; color: var(--g-dim); }
      #theme-heo .moli-gallery-chips button i:last-child { font-size: 0.65rem; color: var(--g-dim); }

      /* 照片墙和右侧信息面板 */
      #theme-heo .moli-gallery-body { display: flex; align-items: flex-start; }
      #theme-heo .moli-gallery-grid { position: relative; flex: 1 1 auto; min-width: 0; }
      #theme-heo .moli-gallery-panel {
        position: sticky;
        top: 5rem;
        flex: none;
        width: 0;
        max-height: calc(100vh - 6rem);
        overflow: hidden;
        opacity: 0;
        transition: width 0.45s var(--g-spring), opacity 0.3s, margin 0.45s var(--g-spring);
      }
      #theme-heo .moli-gallery.has-panel .moli-gallery-panel { width: 18.5rem; margin-left: 0.75rem; opacity: 1; overflow-y: auto; scrollbar-width: none; }
      #theme-heo .moli-gallery-panel::-webkit-scrollbar { display: none; }
      #theme-heo .moli-gallery-empty {
        display: grid;
        justify-items: center;
        gap: 0.75rem;
        padding: 5rem 1rem;
        text-align: center;
        font-size: 0.875rem;
        color: var(--g-dim);
      }
      #theme-heo .moli-gallery-empty > i { font-size: 1.75rem; opacity: 0.6; }
      #theme-heo .moli-gallery-empty button {
        padding: 0.4rem 1rem;
        border-radius: 999px;
        background: var(--g-field);
        color: var(--g-text);
        font-size: 0.8125rem;
        transition: background-color 0.2s;
      }
      #theme-heo .moli-gallery-empty button:hover { background: var(--g-active); }
      #theme-heo .moli-info {
        position: relative;
        display: grid;
        gap: 0.9rem;
        width: 18.5rem;
        padding: 0.25rem 0.25rem 1rem;
        animation: moli-pop-in 0.35s var(--g-spring) both;
      }
      #theme-heo .moli-info.is-empty {
        justify-items: center;
        padding: 4rem 1.5rem;
        text-align: center;
        font-size: 0.8125rem;
        color: var(--g-dim);
      }
      #theme-heo .moli-info.is-empty i { font-size: 1.6rem; opacity: 0.6; }
      #theme-heo .moli-info-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: -0.35rem;
        font-size: 0.75rem;
        color: var(--g-dim);
        font-variant-numeric: tabular-nums;
      }
      #theme-heo .moli-info-head button {
        display: grid;
        place-items: center;
        width: 1.75rem;
        height: 1.75rem;
        border-radius: 50%;
        color: var(--g-icon);
        transition: background-color 0.2s, color 0.2s;
      }
      #theme-heo .moli-info-head button:hover { background: var(--g-hover); color: var(--g-text); }
      #theme-heo .moli-info-preview {
        display: block;
        overflow: hidden;
        border-radius: 0.9rem;
        background: var(--g-field);
        cursor: zoom-in;
      }
      #theme-heo .moli-info-preview img { display: block; width: 100%; max-height: 16rem; object-fit: contain; }
      #theme-heo .moli-info-swatches { display: flex; gap: 0.3rem; height: 1.6rem; }
      #theme-heo .moli-info-swatches > * {
        flex: 1 1 0;
        min-width: 0.9rem;
        border-radius: 0.4rem;
        box-shadow: inset 0 0 0 1px var(--g-line);
        transition: transform 0.2s var(--g-spring);
      }
      #theme-heo .moli-info-swatches button:hover { transform: translateY(-2px) scale(1.06); }
      #theme-heo .moli-info-swatches .is-loading { background: var(--g-field); animation: moli-pulse 1.2s ease-in-out infinite; }
      @keyframes moli-pulse { 50% { opacity: 0.45; } }
      #theme-heo .moli-info-note { font-size: 0.75rem; color: var(--g-dim); }
      #theme-heo .moli-info-about { display: grid; gap: 0.5rem; }
      #theme-heo .moli-info-title { font-size: 1.05rem; font-weight: 700; }
      #theme-heo .moli-info-sub { margin-top: -0.35rem; font-size: 0.75rem; color: var(--g-dim); }
      #theme-heo .moli-info-chips { display: flex; flex-wrap: wrap; gap: 0.35rem; }
      #theme-heo .moli-info-desc { font-size: 0.8125rem; line-height: 1.65; }
      #theme-heo .moli-info section { display: grid; gap: 0.45rem; }
      #theme-heo .moli-info h4 { font-size: 0.75rem; font-weight: 500; color: var(--g-dim); }
      #theme-heo .moli-info-chip {
        justify-self: start;
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.3rem 0.65rem;
        border-radius: 0.5rem;
        background: var(--g-chip);
        font-size: 0.8125rem;
      }
      #theme-heo .moli-info-chip i { font-size: 0.7rem; color: var(--g-dim); }
      #theme-heo .moli-info-field {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        padding: 0.55rem 0.75rem;
        border-radius: 0.6rem;
        background: var(--g-field);
        font-size: 0.8125rem;
        line-height: 1.6;
      }
      #theme-heo .moli-info-field.is-link { transition: background-color 0.2s; }
      #theme-heo .moli-info-field.is-link:hover { background: var(--g-field-hover); }
      #theme-heo .moli-info-field.is-link i { font-size: 0.7rem; color: var(--g-dim); }
      #theme-heo .moli-info-row { display: flex; align-items: center; justify-content: space-between; }
      #theme-heo .moli-info-modes { display: flex; align-items: center; gap: 0.15rem; }
      #theme-heo .moli-info-modes button {
        display: grid;
        place-items: center;
        min-width: 1.6rem;
        height: 1.6rem;
        padding: 0 0.35rem;
        border-radius: 999px;
        font-size: 0.65rem;
        color: var(--g-dim);
        box-shadow: inset 0 0 0 1px transparent;
        transition: box-shadow 0.2s, color 0.2s;
      }
      #theme-heo .moli-info-modes button[aria-pressed='true'] { color: var(--g-text); box-shadow: inset 0 0 0 1.5px var(--g-ring); }
      #theme-heo .moli-info-modes i { width: 0.6rem; height: 0.6rem; border-radius: 50%; }
      #theme-heo .moli-info-hist {
        position: relative;
        height: 7.5rem;
        overflow: hidden;
        border-radius: 0.4rem 0.4rem 0 0;
        background: var(--g-hist);
      }
      #theme-heo .moli-info-hist canvas { display: block; width: 100%; height: 100%; }
      #theme-heo .moli-info-hist span {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        font-size: 0.75rem;
        color: var(--g-dim);
      }
      #theme-heo .moli-info-gradient { height: 4px; border-radius: 0 0 2px 2px; background: linear-gradient(90deg, #000, #fff); }
      #theme-heo .moli-info-clip {
        display: flex;
        justify-content: space-between;
        font-size: 0.75rem;
        color: var(--g-dim);
        font-variant-numeric: tabular-nums;
      }
      #theme-heo .moli-info-clip .is-warn { color: var(--g-warn); }
      #theme-heo .moli-info-stats {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 0.2rem 1rem;
        margin-top: 0.25rem;
        font-size: 0.75rem;
      }
      #theme-heo .moli-info-stats dt { color: var(--g-dim); }
      #theme-heo .moli-info-stats dd { text-align: right; font-variant-numeric: tabular-nums; }
      #theme-heo .moli-info-toast {
        position: sticky;
        bottom: 0.5rem;
        display: flex;
        justify-content: center;
        align-items: flex-end;
        height: 0;
        margin-top: -0.9rem;
        pointer-events: none;
      }
      #theme-heo .moli-info-toast span {
        padding: 0.35rem 0.8rem;
        border-radius: 999px;
        background: var(--g-toast-bg);
        color: var(--g-toast-fg);
        font-size: 0.75rem;
        font-weight: 600;
        animation: moli-pop-in 0.3s var(--g-spring) both;
      }
      #theme-heo .moli-masonry {
        position: relative;
        transition: height 0.5s cubic-bezier(0.2, 0.9, 0.25, 1);
      }
      #theme-heo .moli-masonry-item {
        position: absolute;
        left: 0;
        top: 0;
        padding: 0;
        overflow: hidden;
        border-radius: 0.6rem;
        background: var(--g-tile);
        cursor: zoom-in;
        outline: 2px solid transparent;
        outline-offset: 2px;
        will-change: transform;
        transition:
          transform 0.7s cubic-bezier(0.2, 0.9, 0.25, 1.12),
          width 0.7s cubic-bezier(0.2, 0.9, 0.25, 1.12),
          height 0.7s cubic-bezier(0.2, 0.9, 0.25, 1.12),
          opacity 0.45s,
          outline-color 0.2s,
          box-shadow 0.2s;
      }
      #theme-heo .moli-masonry.is-intro { overflow: clip; }
      #theme-heo .moli-masonry-item:hover { outline-color: var(--g-ring-soft); }
      #theme-heo .moli-masonry-item:focus-visible { outline-color: var(--g-ring); }
      #theme-heo .moli-masonry-item img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.4s;
      }
      #theme-heo .moli-masonry-item:hover img { transform: scale(1.03); }
      #theme-heo .moli-gallery.has-panel .moli-masonry-item { cursor: pointer; }
      /* 选中：照片外一圈底色再一圈深色，和鼠标移上去的淡框分得开 */
      #theme-heo .moli-masonry-item.is-selected {
        z-index: 2;
        outline-color: transparent;
        box-shadow: 0 0 0 2px var(--g-bg), 0 0 0 4px var(--g-ring);
      }

      /* 相册全屏查看 */
      #theme-heo .moli-viewer {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        max-width: none;
        max-height: none;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: #fff;
        overflow: hidden;
      }
      #theme-heo .moli-viewer::backdrop { background: transparent; }
      #theme-heo .moli-viewer button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
      #theme-heo .moli-viewer-scrim {
        position: absolute;
        inset: 0;
        background: rgba(6, 6, 8, 0.97);
        opacity: 0;
        transition: opacity 0.3s;
      }
      #theme-heo .moli-viewer-photo {
        position: fixed;
        overflow: hidden;
        border-radius: 0.5rem;
        transform-origin: 0 0;
        transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.25, 1);
      }
      #theme-heo .moli-viewer-photo img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      #theme-heo .moli-viewer-zoom {
        position: absolute;
        inset: 0;
        transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.25, 1), transform-origin 0.1s;
        cursor: zoom-in;
      }
      #theme-heo .moli-viewer-photo.is-zoomed { overflow: hidden; }
      #theme-heo .moli-viewer-photo.is-zoomed .moli-viewer-zoom { cursor: zoom-out; transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.25, 1); }
      #theme-heo .moli-viewer-photo img:not(.is-low) { opacity: 0; transition: opacity 0.3s; }
      #theme-heo .moli-viewer-photo img.is-ready { opacity: 1; }
      #theme-heo .moli-viewer-strip,
      #theme-heo .moli-viewer-close,
      #theme-heo .moli-viewer-nav,
      #theme-heo .moli-viewer-bar {
        opacity: 0;
        transition: opacity 0.3s, transform 0.3s, background-color 0.2s;
      }
      /* 缩略图条两边给关闭按钮让出位置，滚动时两头淡出 */
      #theme-heo .moli-viewer-strip {
        position: fixed;
        top: 0;
        left: 4.25rem;
        right: 4.25rem;
        height: 96px;
        display: flex;
        align-items: center;
        justify-content: safe center;
        gap: 0.4rem;
        padding: 0 0.75rem;
        overflow-x: auto;
        scrollbar-width: none;
        -webkit-mask-image: linear-gradient(90deg, transparent, #000 0.75rem, #000 calc(100% - 0.75rem), transparent);
        mask-image: linear-gradient(90deg, transparent, #000 0.75rem, #000 calc(100% - 0.75rem), transparent);
        transform: translateY(-10px);
      }
      #theme-heo .moli-viewer-strip::-webkit-scrollbar { display: none; }
      #theme-heo .moli-viewer-strip button {
        flex: none;
        width: 3.25rem;
        height: 3.25rem;
        overflow: hidden;
        border-radius: 0.5rem;
        opacity: 0.45;
        outline: 2px solid transparent;
        outline-offset: 2px;
        transition: opacity 0.2s, outline-color 0.2s;
      }
      #theme-heo .moli-viewer-strip button:hover { opacity: 0.8; }
      #theme-heo .moli-viewer-strip button[aria-current='true'] { opacity: 1; outline-color: #fff; }
      #theme-heo .moli-viewer-strip img { width: 100%; height: 100%; object-fit: cover; }
      #theme-heo .moli-viewer-close {
        position: fixed;
        top: 1.75rem;
        right: 1.25rem;
        display: grid;
        place-items: center;
        width: 2.5rem;
        height: 2.5rem;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.1);
      }
      #theme-heo .moli-viewer-nav {
        position: fixed;
        top: 50%;
        display: grid;
        place-items: center;
        width: 3rem;
        height: 3rem;
        margin-top: -1.5rem;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.08);
      }
      #theme-heo .moli-viewer-nav.is-prev { left: 1.5rem; }
      #theme-heo .moli-viewer-nav.is-next { right: 1.5rem; }
      #theme-heo .moli-viewer-close:hover,
      #theme-heo .moli-viewer-nav:hover { background: rgba(255, 255, 255, 0.2); }
      #theme-heo .moli-viewer-bar {
        position: fixed;
        left: 50%;
        bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
        display: flex;
        align-items: center;
        gap: 0.75rem;
        width: max-content;
        max-width: calc(100% - 2rem);
        padding: 0.5rem 1.1rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        font-size: 0.8125rem;
        color: rgba(255, 255, 255, 0.85);
        transform: translate(-50%, 10px);
      }
      #theme-heo .moli-viewer-info { display: flex; align-items: baseline; gap: 0.75rem; min-width: 0; margin: 0; }
      #theme-heo .moli-viewer-count { flex: none; font-weight: 600; font-variant-numeric: tabular-nums; }
      #theme-heo .moli-viewer-meta { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: 0.75; }
      #theme-heo .moli-viewer-tool {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        margin-right: -0.5rem;
        padding: 0.25rem 0.6rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.1);
        font-size: 0.75rem;
        font-variant-numeric: tabular-nums;
        transition: background-color 0.2s;
      }
      #theme-heo .moli-viewer-tool:hover { background: rgba(255, 255, 255, 0.2); }
      #theme-heo .moli-viewer.is-open .moli-viewer-scrim,
      #theme-heo .moli-viewer.is-open .moli-viewer-strip,
      #theme-heo .moli-viewer.is-open .moli-viewer-close { opacity: 1; transform: none; }
      #theme-heo .moli-viewer.is-open .moli-viewer-nav { opacity: 0.85; }
      #theme-heo .moli-viewer.is-open .moli-viewer-bar { opacity: 1; transform: translate(-50%, 0); }
      @media (max-width: 767px) {
        #theme-heo .moli-gallery { padding: 0.5rem; border-radius: 1rem; }
        #theme-heo .moli-toolbar { flex-wrap: wrap; }
        #theme-heo .moli-tool-pill.is-search { flex-basis: 100%; max-width: none; }
        #theme-heo .moli-tool-pill.is-tools { margin-left: 0; }
        #theme-heo .moli-tool-pill.is-tools { height: 2.9rem; }
        #theme-heo .moli-tool-btn { width: 2.5rem; height: 2.5rem; }
        /* 小面板贴着工具胶囊的左边弹出，不超出屏幕 */
        #theme-heo .moli-tool { position: static; }
        #theme-heo .moli-pop {
          left: 0;
          right: auto;
          width: min(19rem, calc(100vw - 2.5rem));
          max-height: 70vh;
          overflow-y: auto;
          transform-origin: top left;
        }
        #theme-heo .moli-tool-panel,
        #theme-heo .moli-gallery-panel,
        #theme-heo .moli-viewer-nav { display: none; }
        #theme-heo .moli-viewer-bar { border-radius: 1rem; }
        #theme-heo .moli-viewer-info { flex-direction: column; align-items: flex-start; gap: 0.1rem; }
        #theme-heo .moli-viewer-meta {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          white-space: normal;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        #theme-heo .moli-masonry,
        #theme-heo .moli-masonry-item,
        #theme-heo .moli-viewer-photo,
        #theme-heo .moli-viewer-zoom,
        #theme-heo .moli-gallery-panel { transition: none; }
        #theme-heo .moli-pop,
        #theme-heo .moli-info,
        #theme-heo .moli-info-toast span,
        #theme-heo .moli-gallery-chips button { animation: none; }
      }

      #theme-heo .moli-essay-bar-item {
        opacity: 0;
        transform: translateY(60%);
        transition: opacity 0.5s, transform 0.5s;
      }
      #theme-heo .moli-essay-bar-item.is-prev { transform: translateY(-60%); }
      #theme-heo .moli-essay-bar-item.is-active {
        opacity: 1;
        transform: none;
      }
      @media (prefers-reduced-motion: reduce) {
        #theme-heo .moli-essay-bar-item,
        #theme-heo .moli-banner-image { transition: none; }
      }


      /* —— MOLI：侧边栏资料卡（流动渐变底、会转的圆头像，鼠标移上去换成自我介绍） —— */
      /* 右侧栏公告卡片：红色喇叭标题，正文居中，链接用紫红色 */
      #theme-heo .moli-notice-title {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 1.05rem;
        font-weight: 700;
      }
      #theme-heo .moli-notice-title i { color: #ef4444; font-size: 1.1rem; }
      /* heo 原来把公告文字固定成白色（它的公告放在彩色卡片上），这里跟着页面文字颜色走 */
      #theme-heo .moli-notice #announcement-content .notion { color: inherit; }
      #theme-heo .moli-notice #notion-article,
      #theme-heo .moli-notice .notion { padding: 0; margin: 0; width: 100%; }
      #theme-heo .moli-notice .notion-text {
        margin: 0.35rem 0 0;
        padding: 0;
        text-align: center;
        font-size: 0.95rem;
        line-height: 1.7;
      }
      #theme-heo .moli-notice #announcement-content .notion-link {
        color: #d946ef;
        border-bottom: none !important;
        background: none;
        text-decoration: none;
        opacity: 1;
      }
      .dark #theme-heo .moli-notice #announcement-content .notion-link { color: #e879f9; }
      #theme-heo .moli-notice #announcement-content .notion-link:hover { text-decoration: underline; }

      #theme-heo .moli-info-card {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        min-height: 20rem;
        padding: 1rem 1.25rem 1.25rem;
        border-radius: 1rem;
        overflow: hidden;
        color: #fff;
        background-image: linear-gradient(
          135deg,
          var(--heo-color-primary-hover),
          var(--heo-color-primary),
          #7a8cff,
          var(--heo-color-primary-hover)
        );
        background-size: 300% 300%;
        box-shadow: 0 8px 16px -4px rgba(44, 45, 48, 0.08);
        animation: moli-info-flow 15s ease infinite;
      }
      .dark #theme-heo .moli-info-card {
        background-image: linear-gradient(
          135deg,
          color-mix(in srgb, var(--heo-color-primary-hover) 45%, #000),
          color-mix(in srgb, var(--heo-color-primary) 55%, #000),
          color-mix(in srgb, #7a8cff 45%, #000),
          color-mix(in srgb, var(--heo-color-primary-hover) 45%, #000)
        );
        box-shadow: none;
      }
      #theme-heo .moli-info-greeting {
        padding: 0.2rem 0.65rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.18);
        font-size: 0.8125rem;
        line-height: 1.5;
        user-select: none;
        transition: background-color 0.3s, color 0.3s, transform 0.3s;
      }
      #theme-heo .moli-info-greeting:hover {
        background: #fff;
        color: var(--heo-color-primary-hover);
        transform: scale(1.06);
      }
      .dark #theme-heo .moli-info-greeting:hover { color: #111; }
      #theme-heo .moli-info-avatar {
        position: relative;
        width: 118px;
        height: 118px;
        margin: 2.5rem auto 2.75rem;
        transform-origin: center bottom;
        transition: transform 0.35s cubic-bezier(0.69, 0.39, 0, 1.21), opacity 0.3s;
      }
      #theme-heo .moli-info-avatar > img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
        border: 5px solid #fff;
        background: #fff;
        animation: moli-avatar-spin 6s linear infinite;
      }
      #theme-heo .moli-info-status {
        position: absolute;
        right: 0;
        bottom: 0;
        display: grid;
        place-items: center;
        width: 2.1rem;
        height: 2.1rem;
        border-radius: 50%;
        background: #fff;
        font-size: 1.1rem;
        line-height: 1;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
      }
      #theme-heo .moli-info-status img { width: 1.6rem; height: 1.6rem; }
      #theme-heo .moli-info-intro {
        position: absolute;
        inset: 3rem 0 5.5rem;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 0.6rem;
        padding: 0 1.25rem;
        text-align: center;
        font-size: 0.9375rem;
        line-height: 1.5;
        color: rgba(255, 255, 255, 0.9);
        opacity: 0;
        transform: translateY(8px);
        pointer-events: none;
        transition: opacity 0.3s, transform 0.3s;
      }
      #theme-heo .moli-info-card:hover .moli-info-avatar { opacity: 0; transform: scale(0); }
      #theme-heo .moli-info-card:hover .moli-info-intro { opacity: 1; transform: none; }
      /* 底部：名字和三个圆按钮在一行、上下居中；签名单独一行，占满整个宽度 */
      #theme-heo .moli-info-bottom {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        column-gap: 0.75rem;
        row-gap: 0.4rem;
        width: 100%;
        margin-top: auto;
      }
      #theme-heo .moli-info-name {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: #fff;
        font-size: 1.375rem;
        font-weight: 800;
        line-height: 1.2;
      }
      #theme-heo .moli-info-bio {
        grid-column: 1 / -1;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        color: #fff;
        font-size: 0.75rem;
        line-height: 1.4;
        opacity: 0.7;
      }
      #theme-heo .moli-info-links { display: flex; flex: none; gap: 0.5rem; }
      #theme-heo .moli-info-links a {
        display: grid;
        place-items: center;
        width: 2.375rem;
        height: 2.375rem;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.18);
        color: #fff;
        transition: background-color 0.3s, color 0.3s, transform 0.3s;
      }
      #theme-heo .moli-info-links a:hover {
        background: #fff;
        color: var(--heo-color-primary-hover);
        transform: scale(1.1);
      }
      .dark #theme-heo .moli-info-links a:hover { color: #111; }
      @keyframes moli-avatar-spin { to { transform: rotate(360deg); } }
      @keyframes moli-info-flow {
        0%, 100% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
      }
      @media (prefers-reduced-motion: reduce) {
        #theme-heo .moli-info-card,
        #theme-heo .moli-info-avatar > img { animation: none; }
      }

      /* 顶栏往下滚时的页面标题：鼠标移上去变成「回到顶部」胶囊按钮 */
      #theme-heo .moli-totop {
        position: relative;
        display: block;
        max-width: 36rem;
        padding: 0.3rem 1.25rem;
        border-radius: 999px;
        font-weight: 700;
        transition: background-color 0.3s, color 0.3s;
      }
      #theme-heo .moli-totop-title {
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        opacity: 0.85;
        transition: opacity 0.2s;
      }
      #theme-heo .moli-totop-label {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        color: #fff;
        letter-spacing: 0.1em;
        opacity: 0;
        transition: opacity 0.2s;
      }
      #theme-heo .moli-totop:hover,
      #theme-heo .moli-totop:focus-visible { background: var(--heo-color-primary); }
      .dark #theme-heo .moli-totop:hover,
      .dark #theme-heo .moli-totop:focus-visible { background: var(--heo-color-accent); }
      #theme-heo .moli-totop:hover .moli-totop-title,
      #theme-heo .moli-totop:focus-visible .moli-totop-title { opacity: 0; }
      #theme-heo .moli-totop:hover .moli-totop-label,
      #theme-heo .moli-totop:focus-visible .moli-totop-label { opacity: 1; }

      /* 站点图标是圆的 */
      #theme-heo .moli-logo-icon { border-radius: 50%; object-fit: cover; }

      /* —— MOLI：关于页、追番页、音乐馆 —— */
      #theme-heo .moli-tab {
        display: inline-flex;
        align-items: center;
        padding: 0.35rem 1rem;
        border-radius: 999px;
        border: 1px solid #e3e8f7;
        background: var(--heo-color-card);
        font-size: 0.875rem;
        font-weight: 600;
        transition: background-color 0.3s, color 0.3s, border-color 0.3s;
      }
      .dark #theme-heo .moli-tab { background: var(--heo-color-card-dark); border-color: #3d3d3f; }
      #theme-heo .moli-tab:hover { border-color: var(--heo-color-primary); }
      #theme-heo .moli-tab.is-active {
        background: var(--heo-color-primary);
        border-color: var(--heo-color-primary);
        color: #fff;
      }
      .dark #theme-heo .moli-tab.is-active { background: var(--heo-color-accent); border-color: var(--heo-color-accent); color: #1c1917; }

      #theme-heo .moli-bangumi-cover {
        position: relative;
        aspect-ratio: 2 / 3;
        border-radius: 0.75rem;
        overflow: hidden;
        background: var(--heo-color-card-muted);
        box-shadow: 0 8px 16px -8px rgba(0, 0, 0, 0.3);
      }
      .dark #theme-heo .moli-bangumi-cover { background: #2c2c2e; }
      #theme-heo .moli-bangumi-card:hover .moli-bangumi-cover { box-shadow: 0 12px 24px -8px rgba(0, 0, 0, 0.4); }
      #theme-heo .moli-bangumi-score {
        position: absolute;
        top: 0.5rem;
        right: 0.5rem;
        padding: 0.1rem 0.45rem;
        border-radius: 999px;
        background: rgba(0, 0, 0, 0.55);
        color: #ffd166;
        font-size: 0.75rem;
        font-weight: 700;
        backdrop-filter: blur(4px);
      }

      /* 音乐馆：「正在听」大卡片 + 圆角封面方格 + 底部玻璃播放条；全屏歌词是原生 dialog */
      #theme-heo #moli-music { --m1: #64748b; --m2: #475569; --m3: #334155; }
      html:has(#moli-music) #vixcityCanvas { display: none !important; }
      /* 底部播放条浮在页面上，页脚多留出它的高度，滚到底时不被挡住 */
      html:has(#moli-music) #theme-heo footer { padding-bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px)); }
      #theme-heo .moli-music-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.75rem; }
      #theme-heo .moli-music-head h1 { font-size: 2rem; font-weight: 800; letter-spacing: -0.02em; }
      #theme-heo .moli-music-head p { color: var(--heo-color-text-secondary); }
      #theme-heo .moli-music-sec {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin: 1.75rem 0 0.9rem;
        font-size: 1.375rem;
        font-weight: 700;
      }
      #theme-heo .moli-music-sec span { color: var(--heo-color-text-secondary); font-size: 1rem; font-weight: 600; }
      #theme-heo .moli-music-title,
      #theme-heo .moli-music-artist,
      #theme-heo .moli-music-name,
      #theme-heo .moli-music-line {
        display: block;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }

      #theme-heo .moli-music-hero {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        display: flex;
        align-items: center;
        gap: 2rem;
        min-height: 17.5rem;
        padding: 2.25rem 2.25rem 3.25rem;
        border-radius: 1.5rem;
        background: #1d1f2b;
        color: #fff;
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.1), 0 16px 36px -12px rgba(0, 0, 0, 0.22);
      }
      #theme-heo .moli-music-hero-bg {
        position: absolute;
        inset: -60px;
        z-index: -2;
        background-size: cover;
        background-position: center;
        filter: blur(40px) saturate(1.5);
        transform: scale(1.1);
        transition: background-image 0.6s;
      }
      #theme-heo .moli-music-hero::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: -1;
        background:
          linear-gradient(180deg, transparent 55%, rgba(0, 0, 0, 0.4)),
          linear-gradient(90deg, rgba(0, 0, 0, 0.52), rgba(0, 0, 0, 0.2));
      }
      #theme-heo .moli-music-hero-cover {
        flex: none;
        width: 12.5rem;
        height: 12.5rem;
        border-radius: 1rem;
        overflow: hidden;
        background: rgba(255, 255, 255, 0.1);
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
        transition: transform 0.3s;
      }
      #theme-heo .moli-music-hero-cover:not(:disabled):hover { transform: scale(1.03); }
      #theme-heo .moli-music-hero-cover img { width: 100%; height: 100%; object-fit: cover; }
      #theme-heo .moli-music-hero-info { flex: 1; min-width: 0; }
      #theme-heo .moli-music-kicker { font-size: 0.8125rem; font-weight: 600; letter-spacing: 0.04em; opacity: 0.75; }
      #theme-heo .moli-music-hero .moli-music-title { margin-top: 0.25rem; font-size: 1.875rem; font-weight: 800; line-height: 1.25; }
      #theme-heo .moli-music-hero .moli-music-artist { margin-top: 0.125rem; opacity: 0.8; }
      #theme-heo .moli-music-line { max-width: 100%; min-height: 1.5rem; margin-top: 0.875rem; font-weight: 600; text-align: left; opacity: 0.9; }
      #theme-heo .moli-music-line.is-hint { opacity: 0.7; }
      #theme-heo .moli-music-hero .moli-music-title.is-wrap { white-space: normal; font-size: 1.5rem; }
      #theme-heo .moli-music-retry {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        margin-top: 1rem;
        padding: 0.45rem 1.1rem;
        border-radius: 999px;
        background: #fff;
        color: #111;
        font-weight: 600;
      }
      #theme-heo .moli-music-hero button:focus-visible,
      #theme-heo .moli-music-hero .moli-music-bar:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
      #theme-heo .moli-music-time {
        position: absolute;
        right: 2.25rem;
        bottom: 1.75rem;
        display: flex;
        align-items: center;
        gap: 0.4rem;
        font-size: 0.9375rem;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        text-shadow: 0 1px 6px rgba(0, 0, 0, 0.4);
      }
      #theme-heo .moli-music-time i { font-size: 0.75rem; }

      #theme-heo .moli-music-ctrl { display: flex; align-items: center; gap: 0.75rem; margin-top: 1.125rem; }
      #theme-heo .moli-music-ctrl button {
        display: grid;
        place-items: center;
        width: 2.75rem;
        height: 2.75rem;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.28);
        background: rgba(255, 255, 255, 0.18);
        backdrop-filter: blur(20px);
        transition: transform 0.2s, background-color 0.3s;
      }
      #theme-heo .moli-music-ctrl button:hover { background: rgba(255, 255, 255, 0.3); }
      #theme-heo .moli-music-ctrl button:active { transform: scale(0.92); }
      #theme-heo .moli-music-ctrl button.is-main { width: 3.75rem; height: 3.75rem; border: 0; background: #fff; color: #111; font-size: 1.25rem; }
      #theme-heo .moli-music-ctrl .fa-play { margin-left: 0.15em; }

      #theme-heo .moli-music-bar { position: relative; height: 4px; border-radius: 4px; background: rgba(255, 255, 255, 0.3); cursor: pointer; }
      #theme-heo .moli-music-bar::before { content: ''; position: absolute; inset: -8px 0; }
      #theme-heo .moli-music-bar:not(.is-static) { touch-action: none; }
      #theme-heo .moli-music-bar[aria-disabled='true'] { cursor: default; }
      #theme-heo .moli-music-bar.is-static { pointer-events: none; }
      #theme-heo .moli-music-bar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: inherit; background: #fff; transition: width 0.25s linear; }
      #theme-heo .moli-music-bar i.is-dragging { transition: none; }
      #theme-heo .moli-music-bar:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
      #theme-heo .moli-music-hero .moli-music-bar { position: absolute; left: 2.25rem; right: 2.25rem; bottom: 1rem; }

      #theme-heo .moli-music-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr)); gap: 1.5rem 1.25rem; }
      #theme-heo .moli-music-card { min-width: 0; text-align: left; }
      #theme-heo .moli-music-card-cover {
        position: relative;
        aspect-ratio: 1;
        overflow: hidden;
        border-radius: 1.125rem;
        background: var(--heo-color-card-muted);
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
        transition: transform 0.3s, box-shadow 0.3s;
      }
      .dark #theme-heo .moli-music-card-cover { background: #2c2c2e; }
      #theme-heo .moli-music-card:not(.is-locked):not(.is-skeleton):hover .moli-music-card-cover { transform: translateY(-3px); box-shadow: 0 12px 28px rgba(0, 0, 0, 0.16); }
      #theme-heo .moli-music-card.is-locked { cursor: not-allowed; }
      #theme-heo .moli-music-card.is-skeleton .moli-music-card-cover { animation: moli-music-pulse 1.4s ease-in-out infinite; }
      #theme-heo .moli-music-card.is-skeleton .moli-music-name,
      #theme-heo .moli-music-card.is-skeleton .moli-music-artist { width: 70%; margin-top: 0.5rem; border-radius: 0.375rem; background: var(--heo-color-card-muted); }
      #theme-heo .moli-music-card.is-skeleton .moli-music-artist { width: 45%; }
      .dark #theme-heo .moli-music-card.is-skeleton .moli-music-name,
      .dark #theme-heo .moli-music-card.is-skeleton .moli-music-artist { background: #2c2c2e; }
      @keyframes moli-music-pulse { 50% { opacity: 0.55; } }
      #theme-heo .moli-music-card-cover img { width: 100%; height: 100%; object-fit: cover; }
      #theme-heo .moli-music-badge {
        position: absolute;
        top: 0.625rem;
        right: 0.625rem;
        display: grid;
        place-items: center;
        min-width: 1.875rem;
        height: 1.625rem;
        padding: 0 0.55rem;
        border-radius: 999px;
        background: var(--heo-color-primary);
        color: #fff;
        font-size: 0.8125rem;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.26), 0 0 0 1px rgba(0, 0, 0, 0.1);
      }
      .dark #theme-heo .moli-music-badge { background: var(--heo-color-accent); color: #1c1917; }
      #theme-heo .moli-music-card.is-locked .moli-music-badge,
      #theme-heo .moli-music-card.is-preview .moli-music-badge { background: rgba(60, 60, 67, 0.72); color: #fff; }
      #theme-heo .moli-music-card.is-locked img { filter: grayscale(0.8); opacity: 0.6; }
      #theme-heo .moli-music-card .moli-music-name { margin-top: 0.625rem; font-weight: 600; }
      #theme-heo .moli-music-card .moli-music-artist { font-size: 0.875rem; color: var(--heo-color-text-secondary); }
      #theme-heo .moli-music-card.is-current .moli-music-name { color: var(--heo-color-primary); }
      .dark #theme-heo .moli-music-card.is-current .moli-music-name { color: var(--heo-color-accent); }
      #theme-heo .moli-music-card:focus-visible { outline: none; }
      #theme-heo .moli-music-card:focus-visible .moli-music-card-cover { box-shadow: 0 0 0 3px var(--heo-color-primary); }
      .dark #theme-heo .moli-music-card:focus-visible .moli-music-card-cover { box-shadow: 0 0 0 3px var(--heo-color-accent); }

      #theme-heo .moli-eq { display: inline-flex; align-items: flex-end; gap: 2px; height: 0.75rem; }
      #theme-heo .moli-eq i { width: 3px; height: 30%; border-radius: 2px; background: currentColor; animation: moli-eq 1s ease-in-out infinite paused; }
      #theme-heo .moli-eq i:nth-child(2) { animation-delay: -0.3s; }
      #theme-heo .moli-eq i:nth-child(3) { animation-delay: -0.6s; }
      #theme-heo .moli-eq.is-playing i { animation-play-state: running; }
      @keyframes moli-eq { 0%, 100% { height: 30%; } 50% { height: 100%; } }

      #theme-heo .moli-music-mini {
        position: fixed;
        left: 50%;
        bottom: calc(1.125rem + env(safe-area-inset-bottom, 0px));
        z-index: 35;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        width: min(37.5rem, calc(100% - 2rem));
        height: 4.25rem;
        padding: 0 0.625rem;
        overflow: hidden;
        border-radius: 1.375rem;
        border: 1px solid rgba(255, 255, 255, 0.75);
        background: rgba(255, 255, 255, 0.62);
        backdrop-filter: blur(24px) saturate(180%);
        -webkit-backdrop-filter: blur(24px) saturate(180%);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.14);
        opacity: 0;
        pointer-events: none;
        transform: translate(-50%, calc(100% + 2rem));
        transition: transform 0.45s cubic-bezier(0.22, 0.61, 0.36, 1), opacity 0.3s;
      }
      .dark #theme-heo .moli-music-mini { border-color: rgba(255, 255, 255, 0.12); background: rgba(40, 40, 44, 0.6); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5); }
      #theme-heo .moli-music-mini.is-shown { opacity: 1; pointer-events: auto; transform: translate(-50%, 0); }
      #theme-heo .moli-music-mini-open { display: flex; flex: 1; align-items: center; gap: 0.75rem; min-width: 0; text-align: left; }
      #theme-heo .moli-music-mini-open img { flex: none; width: 3rem; height: 3rem; border-radius: 0.75rem; object-fit: cover; }
      #theme-heo .moli-music-mini .moli-music-name { font-weight: 600; }
      #theme-heo .moli-music-mini .moli-music-artist { font-size: 0.8125rem; color: var(--heo-color-text-secondary); }
      #theme-heo .moli-music-mini .moli-music-ctrl { gap: 0.125rem; margin: 0; }
      #theme-heo .moli-music-mini .moli-music-ctrl button,
      #theme-heo .moli-music-mini .moli-music-ctrl button.is-main { width: 2.5rem; height: 2.5rem; border: 0; background: transparent; color: inherit; font-size: 1rem; backdrop-filter: none; }
      #theme-heo .moli-music-mini .moli-music-ctrl button:hover { background: rgba(127, 127, 127, 0.15); }
      #theme-heo .moli-music-mini .moli-music-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; border-radius: 0; background: transparent; }
      #theme-heo .moli-music-mini .moli-music-bar i { background: var(--heo-color-primary); }
      .dark #theme-heo .moli-music-mini .moli-music-bar i { background: var(--heo-color-accent); }

      #theme-heo .moli-music-toast {
        position: fixed;
        left: 50%;
        bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px));
        z-index: 60;
        max-width: calc(100% - 2rem);
        padding: 0.625rem 1.125rem;
        border-radius: 999px;
        background: rgba(30, 30, 34, 0.82);
        backdrop-filter: blur(16px);
        color: #fff;
        font-size: 0.875rem;
        opacity: 0;
        pointer-events: none;
        transform: translate(-50%, 1rem);
        transition: opacity 0.35s, transform 0.35s;
      }
      #theme-heo .moli-music-toast.is-shown { opacity: 1; transform: translate(-50%, 0); }

      #theme-heo .moli-lyric-view {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        max-width: none;
        max-height: none;
        margin: 0;
        padding: 0;
        border: 0;
        overflow: hidden;
        background: #111;
        color: #fff;
        --m1: #64748b;
        --m2: #475569;
        --m3: #334155;
        animation: moli-lyric-in 0.45s cubic-bezier(0.22, 0.61, 0.36, 1);
      }
      #theme-heo .moli-lyric-view::backdrop { background: rgba(0, 0, 0, 0.4); }
      #theme-heo .moli-lyric-view button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
      @keyframes moli-lyric-in { from { opacity: 0; transform: translateY(4%); } }
      #theme-heo .moli-lyric-bg { position: absolute; inset: 0; overflow: hidden; }
      #theme-heo .moli-lyric-bg img { position: absolute; inset: -20%; width: 140%; height: 140%; object-fit: cover; filter: blur(80px) saturate(1.6); opacity: 0.75; }
      #theme-heo .moli-lyric-bg::after { content: ''; position: absolute; inset: 0; background: rgba(0, 0, 0, 0.28); }
      #theme-heo .moli-lyric-blob {
        position: absolute;
        width: 60vmax;
        height: 60vmax;
        border-radius: 50%;
        filter: blur(90px);
        opacity: 0.55;
        mix-blend-mode: screen;
        transition: background-color 1.2s;
      }
      #theme-heo .moli-lyric-blob.is-1 { left: -15vmax; top: -20vmax; background: var(--m1); animation: moli-drift-1 22s ease-in-out infinite alternate; }
      #theme-heo .moli-lyric-blob.is-2 { right: -20vmax; top: 10vmax; background: var(--m2); animation: moli-drift-2 26s ease-in-out infinite alternate; }
      #theme-heo .moli-lyric-blob.is-3 { left: 20vmax; bottom: -30vmax; background: var(--m3); animation: moli-drift-3 30s ease-in-out infinite alternate; }
      @keyframes moli-drift-1 { to { transform: translate(18vmax, 14vmax) scale(1.2); } }
      @keyframes moli-drift-2 { to { transform: translate(-16vmax, 10vmax) scale(0.85); } }
      @keyframes moli-drift-3 { to { transform: translate(-12vmax, -16vmax) scale(1.15); } }
      #theme-heo .moli-lyric-close {
        position: absolute;
        top: 1rem;
        left: 1rem;
        z-index: 2;
        display: grid;
        place-items: center;
        width: 2.75rem;
        height: 2.75rem;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.14);
        transition: background-color 0.3s;
      }
      #theme-heo .moli-lyric-close:hover { background: rgba(255, 255, 255, 0.26); }
      #theme-heo .moli-lyric-inner {
        position: relative;
        display: grid;
        grid-template-columns: minmax(16rem, 25rem) 1fr;
        gap: 7vw;
        align-items: center;
        max-width: 77.5rem;
        height: 100%;
        margin: 0 auto;
        padding: 4.5rem 1.5rem 2.5rem;
      }
      #theme-heo .moli-lyric-side { min-width: 0; }
      #theme-heo .moli-lyric-cover {
        display: block;
        width: 100%;
        aspect-ratio: 1;
        border-radius: 1.125rem;
        object-fit: cover;
        background: rgba(255, 255, 255, 0.1);
        box-shadow: 0 30px 70px rgba(0, 0, 0, 0.45);
        transform: scale(0.92);
        transition: transform 0.6s cubic-bezier(0.22, 0.61, 0.36, 1);
      }
      #theme-heo .moli-lyric-view.is-playing .moli-lyric-cover { transform: none; }
      #theme-heo .moli-lyric-meta { min-width: 0; margin-top: 1.5rem; }
      #theme-heo .moli-lyric-title { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 1.375rem; font-weight: 700; }
      #theme-heo .moli-lyric-artist { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; opacity: 0.7; }
      #theme-heo .moli-lyric-panel .moli-music-bar { margin-top: 1.125rem; height: 6px; background: rgba(255, 255, 255, 0.25); }
      #theme-heo .moli-lyric-panel .moli-music-bar i { background: rgba(255, 255, 255, 0.92); }
      #theme-heo .moli-lyric-times { display: flex; justify-content: space-between; margin-top: 0.375rem; font-size: 0.75rem; font-variant-numeric: tabular-nums; opacity: 0.65; }
      #theme-heo .moli-lyric-panel .moli-music-ctrl { justify-content: center; gap: 1.75rem; margin-top: 0.5rem; }
      #theme-heo .moli-lyric-panel .moli-music-ctrl button { width: 3.25rem; height: 3.25rem; border: 0; background: transparent; font-size: 1.5rem; backdrop-filter: none; }
      #theme-heo .moli-lyric-panel .moli-music-ctrl button:hover { background: rgba(255, 255, 255, 0.12); }
      #theme-heo .moli-lyric-panel .moli-music-ctrl button.is-main { width: 4rem; height: 4rem; background: transparent; color: #fff; font-size: 2.25rem; }
      #theme-heo .moli-lyric-lines {
        position: relative;
        height: 76vh;
        padding: 26vh 0 44vh;
        overflow-y: auto;
        overscroll-behavior: contain;
        scrollbar-width: none;
        mask-image: linear-gradient(transparent, #000 14%, #000 78%, transparent);
        -webkit-mask-image: linear-gradient(transparent, #000 14%, #000 78%, transparent);
      }
      #theme-heo .moli-lyric-lines::-webkit-scrollbar { display: none; }
      #theme-heo .moli-lyric-line {
        display: block;
        width: 100%;
        margin: 0 0 1em;
        text-align: left;
        font-size: clamp(1.5rem, 2.8vw, 2.375rem);
        font-weight: 800;
        line-height: 1.3;
        letter-spacing: -0.01em;
        opacity: 0.28;
        filter: blur(calc(var(--d, 3) * 0.7px));
        transform: scale(0.96);
        transform-origin: left center;
        transition: opacity 0.6s, transform 0.6s, filter 0.6s;
      }
      #theme-heo .moli-lyric-line small { display: block; margin-top: 0.3em; font-size: max(0.875rem, 0.58em); font-weight: 600; line-height: 1.45; opacity: 0.85; }
      #theme-heo .moli-lyric-line:hover,
      #theme-heo .moli-lyric-line:focus-visible { opacity: 0.75; filter: none; }
      #theme-heo .moli-lyric-line.is-next { opacity: 0.75; }
      #theme-heo .moli-lyric-lines.is-browsing .moli-lyric-line:not(.is-active) { opacity: 0.5; filter: none; }
      #theme-heo .moli-lyric-line.is-active { opacity: 1; filter: none; transform: none; }
      #theme-heo .moli-lyric-line.is-gap { font-size: 1.5rem; letter-spacing: 0.3em; }
      #theme-heo .moli-lyric-line:disabled { opacity: 0.12; cursor: default; }
      #theme-heo .moli-lyric-empty { font-size: 1.75rem; font-weight: 800; opacity: 0.5; }

      @media (max-width: 767px) {
        #theme-heo .moli-music-head h1 { font-size: 1.75rem; }
        #theme-heo .moli-music-hero { align-items: flex-start; gap: 1rem; min-height: 0; padding: 1.375rem 1.375rem 3.5rem; }
        #theme-heo .moli-music-hero-cover { width: 5.5rem; height: 5.5rem; border-radius: 0.75rem; }
        #theme-heo .moli-music-hero .moli-music-title { font-size: 1.375rem; }
        #theme-heo .moli-music-line { margin-top: 0.5rem; }
        #theme-heo .moli-music-hero .moli-music-ctrl { margin-top: 0.75rem; }
        #theme-heo .moli-music-hero .moli-music-ctrl button { width: 2.5rem; height: 2.5rem; }
        #theme-heo .moli-music-hero .moli-music-ctrl button.is-main { width: 3.25rem; height: 3.25rem; font-size: 1.1rem; }
        #theme-heo .moli-music-time { right: 1.375rem; bottom: 1.5rem; font-size: 0.875rem; }
        #theme-heo .moli-music-hero .moli-music-bar { left: 1.375rem; right: 1.375rem; bottom: 0.875rem; }
        #theme-heo .moli-music-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem 0.875rem; }
        #theme-heo .moli-music-mini .moli-music-ctrl button:first-child { display: none; }

        #theme-heo .moli-lyric-inner { display: flex; flex-direction: column; align-items: stretch; gap: 1rem; height: 100dvh; padding: 4.25rem 1.25rem calc(1.5rem + env(safe-area-inset-bottom, 0px)); }
        #theme-heo .moli-lyric-side { display: contents; }
        #theme-heo .moli-lyric-now { display: flex; order: 1; align-items: center; gap: 0.875rem; }
        #theme-heo .moli-lyric-cover { width: 4rem; flex: none; border-radius: 0.625rem; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35); }
        #theme-heo .moli-lyric-meta { margin-top: 0; }
        #theme-heo .moli-lyric-title { font-size: 1.125rem; }
        #theme-heo .moli-lyric-lines { order: 2; flex: 1; height: auto; min-height: 0; padding: 12vh 0 40vh; }
        #theme-heo .moli-lyric-line { font-size: 1.5rem; }
        #theme-heo .moli-lyric-panel { order: 3; }
        #theme-heo .moli-lyric-close { top: 0.875rem; left: 1.25rem; }
        #theme-heo .moli-lyric-empty { font-size: 1.375rem; }
      }
      @media (prefers-reduced-motion: reduce) {
        #theme-heo .moli-lyric-blob,
        #theme-heo .moli-eq i { animation: none; }
        #theme-heo .moli-music-card.is-skeleton .moli-music-card-cover { animation: none; }
        #theme-heo .moli-lyric-line,
        #theme-heo .moli-music-mini { transition: none; }
        #theme-heo .moli-lyric-view { animation: none; }
      }

      #theme-heo .moli-about-avatar {
        width: 8rem;
        height: 8rem;
        border-radius: 999px;
        padding: 4px;
        background: rgba(255, 255, 255, 0.35);
        box-shadow: 0 16px 32px -12px rgba(0, 0, 0, 0.45);
      }
      #theme-heo .moli-about-tag {
        padding: 0.3rem 0.9rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.16);
        border: 1px solid rgba(255, 255, 255, 0.25);
        font-size: 0.875rem;
        font-weight: 600;
      }
      #theme-heo .moli-about-social {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 2.5rem;
        height: 2.5rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.16);
        transition: background-color 0.3s, color 0.3s, transform 0.3s;
      }
      #theme-heo .moli-about-social:hover {
        background: #fff;
        color: var(--heo-color-primary);
        transform: translateY(-2px);
      }
      #theme-heo .moli-skill {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.25rem 0.85rem 0.25rem 0.25rem;
        border-radius: 999px;
        background: var(--heo-color-card-muted);
      }
      .dark #theme-heo .moli-skill { background: #2c2c2e; }
      #theme-heo .moli-skill-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 2rem;
        height: 2rem;
        border-radius: 999px;
      }
      #theme-heo .moli-skill-icon img { width: 1.15rem; height: 1.15rem; }
      #theme-heo .moli-more-link {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.75rem 0.25rem;
        border-bottom: 1px dashed #e3e8f7;
        transition: color 0.3s;
      }
      .dark #theme-heo .moli-more-link { border-color: #3d3d3f; }
      #theme-heo .moli-more-link:last-child { border-bottom: 0; }
      #theme-heo .moli-more-link:hover { color: var(--heo-color-primary); }
      .dark #theme-heo .moli-more-link:hover { color: var(--heo-color-accent); }

      body {
        background-color: var(--heo-color-bg, ${bgColor});
      }

      html.dark body {
        background-color: var(--heo-color-bg-dark, ${bgDarkColor});
      }

      // 公告栏中的字体固定白色
      #theme-heo #announcement-content .notion {
        color: white;
      }

      ::-webkit-scrollbar-thumb {
        background: rgba(60, 60, 67, 0.4);
        border-radius: 8px;
        cursor: pointer;
      }

      ::-webkit-scrollbar {
        width: 8px;
        height: 8px;
      }

      #more {
        white-space: nowrap;
      }

      .today-card-cover {
        -webkit-mask-image: linear-gradient(to top, transparent 5%, black 70%);
        mask-image: linear-gradient(to top, transparent 5%, black 70%);
      }

      .recent-top-post-group::-webkit-scrollbar {
        display: none;
      }

      .scroll-hidden::-webkit-scrollbar {
        display: none;
      }

      * {
        box-sizing: border-box;
      }

      // 标签滚动动画
      .tags-group-wrapper {
        animation: rowup 60s linear infinite;
      }

      @keyframes rowup {
        0% {
          transform: translateX(0%);
        }
        100% {
          transform: translateX(-50%);
        }
      }

      ${themeConsoleStyle('heo', CONFIG)}
  `}</style>
  )
}

export { Style }
