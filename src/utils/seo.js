'use strict';

const env = require('../config/env');

function toAbsoluteUrl(pathOrUrl, siteUrl = env.siteUrl) {
  if (!pathOrUrl) return siteUrl;
  const trimmed = String(pathOrUrl).trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${siteUrl}${cleanPath}`;
}

function formatIsoDuration(totalSeconds) {
  const sec = Math.max(0, Number.parseInt(totalSeconds, 10) || 0);
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;
  let result = 'PT';
  if (hours > 0) result += `${hours}H`;
  if (minutes > 0) result += `${minutes}M`;
  if (seconds > 0 || result === 'PT') result += `${seconds}S`;
  return result;
}

/**
 * Serialisasi JSON-LD aman dari penutupan tag </script>
 */
function safeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function buildMeta({
  title,
  description,
  canonicalPath = '/',
  ogType = 'website',
  ogImage = '/images/og-default.png',
  robots = 'index, follow',
  publishedTime = null,
  modifiedTime = null,
} = {}) {
  const canonical = toAbsoluteUrl(canonicalPath);
  const fullTitle = title ? `${title} | ${env.siteName}` : env.siteName;
  const cleanDescription = String(
    description ||
      'Salurkan donasi kemanusiaan Program Palestina Dompet Dhuafa untuk bantuan pangan, medis darurat, air bersih, dan shelter bagi warga Gaza dan Palestina.'
  ).slice(0, 320);

  return {
    title: fullTitle,
    rawTitle: title || env.siteName,
    description: cleanDescription,
    canonical,
    robots,
    og: {
      title: fullTitle,
      description: cleanDescription,
      type: ogType,
      url: canonical,
      image: toAbsoluteUrl(ogImage),
      siteName: env.siteName,
      locale: 'id_ID',
      publishedTime,
      modifiedTime,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: cleanDescription,
      image: toAbsoluteUrl(ogImage),
    },
  };
}

function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${env.siteUrl}/#organization`,
    name: 'Dompet Dhuafa',
    alternateName: 'Program Palestina - Dompet Dhuafa',
    url: env.siteUrl,
    logo: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl('/images/logo-dd-palestina.svg'),
    },
    sameAs: [
      'https://digital.dompetdhuafa.org',
      'https://www.dompetdhuafa.org',
    ],
  };
}

function buildWebsiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${env.siteUrl}/#website`,
    name: env.siteName,
    url: env.siteUrl,
    inLanguage: 'id-ID',
    publisher: {
      '@id': `${env.siteUrl}/#organization`,
    },
  };
}

function buildBreadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.url),
    })),
  };
}

function buildNewsArticleJsonLd(article) {
  const url = toAbsoluteUrl(`/berita/${article.slug}`);
  const publishedIso = article.published_at
    ? new Date(article.published_at).toISOString()
    : new Date().toISOString();

  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    headline: article.seo_title || article.title,
    description: article.seo_description || article.excerpt,
    image: [toAbsoluteUrl(article.cover_image)],
    datePublished: publishedIso,
    dateModified: publishedIso,
    inLanguage: 'id-ID',
    articleSection: article.program_category || 'Kemanusiaan Palestina',
    author: {
      '@type': 'Organization',
      name: 'Tim Kemanusiaan Dompet Dhuafa',
      url: env.siteUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Dompet Dhuafa',
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteUrl('/images/logo-dd-palestina.svg'),
      },
    },
  };
}

function buildVideoObjectJsonLd(video) {
  const uploadDate = video.created_at
    ? new Date(video.created_at).toISOString()
    : new Date().toISOString();

  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: `Dokumentasi video ${video.title} - ${video.program_title || 'Program Palestina Dompet Dhuafa'}.`,
    thumbnailUrl: [toAbsoluteUrl(video.thumbnail_url)],
    uploadDate,
    duration: formatIsoDuration(video.duration_sec),
    embedUrl: video.video_embed_url,
    contentUrl: video.video_embed_url,
    inLanguage: 'id-ID',
    publisher: {
      '@type': 'Organization',
      name: 'Dompet Dhuafa',
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteUrl('/images/logo-dd-palestina.svg'),
      },
    },
  };
}

function buildFaqJsonLd(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

module.exports = {
  toAbsoluteUrl,
  formatIsoDuration,
  safeJsonLd,
  buildMeta,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  buildBreadcrumbJsonLd,
  buildNewsArticleJsonLd,
  buildVideoObjectJsonLd,
  buildFaqJsonLd,
};
