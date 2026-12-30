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

function getLangLocale(lang) {
  return lang === 'en'
    ? { ogLocale: 'en_US', ogAlternate: 'id_ID', inLanguage: 'en-US' }
    : { ogLocale: 'id_ID', ogAlternate: 'en_US', inLanguage: 'id-ID' };
}

function buildMeta({
  title,
  description,
  canonicalPath = '/',
  alternates = null,
  lang = 'id',
  ogType = 'website',
  ogImage = null,
  robots = 'index, follow',
  publishedTime = null,
  modifiedTime = null,
  settings = null,
} = {}) {
  const { ogLocale, ogAlternate } = getLangLocale(lang);
  const resolvedSiteName = settings
    ? settings.site_brand_sub
      ? `${settings.site_name} - ${settings.site_brand_sub}`
      : settings.site_name
    : env.siteName;
  const resolvedOgImage = ogImage || (settings && settings.og_image_url) || '/images/og-default.png';
  const defaultDesc =
    (settings && settings.meta_description) ||
    (lang === 'en'
      ? 'Support Dompet Dhuafa Palestine Humanitarian Relief Program for food, medical aid, clean water, and shelter.'
      : 'Salurkan donasi kemanusiaan Program Palestina Dompet Dhuafa untuk bantuan pangan, medis darurat, air bersih, dan shelter bagi warga Gaza dan Palestina.');

  const canonical = toAbsoluteUrl(canonicalPath);
  const sep = (settings && settings.seo_title_separator) || '|';
  const fullTitle = title ? `${title} ${sep} ${resolvedSiteName}` : resolvedSiteName;
  const cleanDescription = String(description || defaultDesc).slice(0, 320);

  const indexingBlocked = settings && settings.seo_allow_indexing === '0';
  const finalRobots = indexingBlocked ? 'noindex, nofollow' : robots;

  const hreflangs = alternates
    ? [
        { lang: 'id', href: toAbsoluteUrl(alternates.id) },
        { lang: 'en', href: toAbsoluteUrl(alternates.en) },
        { lang: 'x-default', href: toAbsoluteUrl(alternates.id) },
      ]
    : [];

  return {
    title: fullTitle,
    rawTitle: title || resolvedSiteName,
    description: cleanDescription,
    canonical,
    hreflangs,
    robots: finalRobots,
    googleVerification: (settings && settings.seo_google_verification) || '',
    bingVerification: (settings && settings.seo_bing_verification) || '',
    og: {
      title: fullTitle,
      description: cleanDescription,
      type: ogType,
      url: canonical,
      image: toAbsoluteUrl(resolvedOgImage),
      siteName: resolvedSiteName,
      locale: ogLocale,
      localeAlternate: ogAlternate,
      publishedTime,
      modifiedTime,
    },
    twitter: {
      card: 'summary_large_image',
      site: (settings && settings.seo_twitter_handle) || '',
      title: fullTitle,
      description: cleanDescription,
      image: toAbsoluteUrl(resolvedOgImage),
    },
  };
}

function buildOrganizationJsonLd(settings = null) {
  const orgName = (settings && settings.site_brand_sub) || 'Dompet Dhuafa';
  const fullSiteName = settings
    ? settings.site_brand_sub
      ? `${settings.site_name} - ${settings.site_brand_sub}`
      : settings.site_name
    : env.siteName;
  const logoPath = (settings && settings.logo_url) || '/images/logo-dd-palestina.svg';

  const sameAsSet = new Set([
    'https://digital.dompetdhuafa.org',
    'https://www.dompetdhuafa.org',
  ]);
  if (settings) {
    [
      settings.seo_social_instagram,
      settings.seo_social_youtube,
      settings.seo_social_facebook,
      settings.seo_social_twitter,
      settings.seo_social_tiktok,
    ].forEach((url) => {
      if (url && /^https:\/\//i.test(url)) sameAsSet.add(url);
    });
  }

  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${env.siteUrl}/#organization`,
    name: orgName,
    alternateName: fullSiteName,
    url: env.siteUrl,
    logo: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl(logoPath),
    },
    sameAs: Array.from(sameAsSet),
  };

  if (settings && (settings.seo_org_phone || settings.seo_org_email)) {
    org.contactPoint = [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        ...(settings.seo_org_phone ? { telephone: settings.seo_org_phone } : {}),
        ...(settings.seo_org_email ? { email: settings.seo_org_email } : {}),
        availableLanguage: ['Indonesian', 'English'],
      },
    ];
  }

  return org;
}

function buildWebsiteJsonLd(settings = null, lang = 'id') {
  const { inLanguage } = getLangLocale(lang);
  const fullSiteName = settings
    ? settings.site_brand_sub
      ? `${settings.site_name} - ${settings.site_brand_sub}`
      : settings.site_name
    : env.siteName;

  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${env.siteUrl}/#website`,
    name: fullSiteName,
    description: (settings && settings.site_tagline) || undefined,
    url: lang === 'en' ? `${env.siteUrl}/en` : env.siteUrl,
    inLanguage,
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

function buildNewsArticleJsonLd(article, settings = null, lang = 'id') {
  const { inLanguage } = getLangLocale(lang);
  const articlePath = lang === 'en' ? `/en/news/${article.slug}` : `/berita/${article.slug}`;
  const url = toAbsoluteUrl(articlePath);
  const publishedIso = article.published_at
    ? new Date(article.published_at).toISOString()
    : new Date().toISOString();
  const orgName = (settings && settings.site_brand_sub) || 'Dompet Dhuafa';
  const logoPath = (settings && settings.logo_url) || '/images/logo-dd-palestina.svg';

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
    inLanguage,
    articleSection:
      article.program_category || (lang === 'en' ? 'Palestine Humanitarian Relief' : 'Kemanusiaan Palestina'),
    author: {
      '@type': 'Organization',
      name: lang === 'en' ? `${orgName} Humanitarian Team` : `Tim Kemanusiaan ${orgName}`,
      url: env.siteUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: orgName,
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteUrl(logoPath),
      },
    },
  };
}

function buildVideoObjectJsonLd(video, settings = null, lang = 'id') {
  const { inLanguage } = getLangLocale(lang);
  const uploadDate = video.created_at
    ? new Date(video.created_at).toISOString()
    : new Date().toISOString();
  const orgName = (settings && settings.site_brand_sub) || 'Dompet Dhuafa';
  const logoPath = (settings && settings.logo_url) || '/images/logo-dd-palestina.svg';

  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description:
      lang === 'en'
        ? `Documentary video: ${video.title} - ${video.program_title || 'Dompet Dhuafa Palestine Relief Program'}.`
        : `Dokumentasi video ${video.title} - ${video.program_title || 'Program Palestina Dompet Dhuafa'}.`,
    thumbnailUrl: [toAbsoluteUrl(video.thumbnail_url)],
    uploadDate,
    duration: formatIsoDuration(video.duration_sec),
    embedUrl: video.video_embed_url,
    contentUrl: video.video_embed_url,
    inLanguage,
    publisher: {
      '@type': 'Organization',
      name: orgName,
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteUrl(logoPath),
      },
    },
  };
}

function buildFaqJsonLd(faqs, lang = 'id') {
  const { inLanguage } = getLangLocale(lang);
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage,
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
