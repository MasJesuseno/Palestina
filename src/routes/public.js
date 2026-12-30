'use strict';

const express = require('express');
const env = require('../config/env');
const programRepo = require('../repositories/programRepo');
const newsRepo = require('../repositories/newsRepo');
const photoRepo = require('../repositories/photoRepo');
const videoRepo = require('../repositories/videoRepo');
const faqRepo = require('../repositories/faqRepo');
const { publicPageCache } = require('../middleware/security');
const {
  buildDonationUrl,
  buildPhotoDonateUrl,
  buildVideoDonateUrl,
} = require('../utils/utm');
const {
  buildMeta,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  buildBreadcrumbJsonLd,
  buildNewsArticleJsonLd,
  buildVideoObjectJsonLd,
  buildFaqJsonLd,
} = require('../utils/seo');
const {
  localizeProgram,
  localizeNews,
  localizePhoto,
  localizeVideo,
  localizeFaq,
  buildSwitchPaths,
} = require('../utils/i18n');

const router = express.Router();

// ---------------------------------------------------------------------------
// Handler: Landing Page (/ dan /en)
// ---------------------------------------------------------------------------
async function handleHome(req, res, next) {
  try {
    const lang = res.locals.lang;
    const settings = res.locals.settings;

    const [rawPrograms, rawLatestNews, rawPhotos, rawVideos, rawFaqs] = await Promise.all([
      programRepo.getAllPrograms(),
      newsRepo.getLatestNews(3),
      photoRepo.getTopPhotos(6),
      videoRepo.getTopVideos(4),
      faqRepo.getActiveFaqs(),
    ]);

    const programs = rawPrograms.map((p) => localizeProgram(p, lang));
    const featuredPrograms = programs.filter((p) => p.is_featured).slice(0, 4);
    const displayPrograms = (featuredPrograms.length ? featuredPrograms : programs.slice(0, 4)).map(
      (p) => ({
        ...p,
        donateLink: buildDonationUrl(p.donate_url, {
          medium: 'program',
          campaign: p.slug,
          content: String(p.id),
        }),
      })
    );

    const latestNews = rawLatestNews.map((item) => localizeNews(item, lang));

    const enrichedPhotos = rawPhotos.map((photo) => {
      const loc = localizePhoto(photo, lang);
      return {
        ...loc,
        donateLink: buildPhotoDonateUrl(photo),
      };
    });

    const enrichedVideos = rawVideos.map((video) => {
      const loc = localizeVideo(video, lang);
      return {
        ...loc,
        donateLink: buildVideoDonateUrl(video),
      };
    });

    const faqs = rawFaqs.map((faq) => localizeFaq(faq, lang));

    const heroDonateUrl = buildDonationUrl(
      `${env.donationBaseUrl}${settings.donation_default_path || '/donasi/palestina'}`,
      {
        medium: 'hero',
        campaign: 'program-palestina',
        content: 'hero_primary',
      }
    );

    const switchPaths = buildSwitchPaths('home');
    res.locals.switchPaths = switchPaths;

    const meta = buildMeta({
      title: settings.seo_home_title || settings.site_tagline,
      description: settings.seo_home_description || settings.meta_description,
      canonicalPath: switchPaths[lang],
      alternates: switchPaths,
      lang,
      ogType: 'website',
      ogImage: settings.og_image_url,
      settings,
    });

    const jsonLdList = [
      buildOrganizationJsonLd(settings),
      buildWebsiteJsonLd(settings, lang),
      ...(faqs.length ? [buildFaqJsonLd(faqs, lang)] : []),
      ...enrichedVideos.map((v) => buildVideoObjectJsonLd(v, settings, lang)),
    ];

    res.render('public/home', {
      meta,
      jsonLdList,
      activeNav: 'home',
      heroDonateUrl,
      programs: displayPrograms,
      allPrograms: programs,
      latestNews,
      photos: enrichedPhotos,
      videos: enrichedVideos,
      faqs,
    });
  } catch (err) {
    next(err);
  }
}

// ---------------------------------------------------------------------------
// Handler: Arsip Berita (/berita dan /en/news)
// ---------------------------------------------------------------------------
async function handleNewsList(req, res, next) {
  try {
    const lang = res.locals.lang;
    const t = res.locals.t;
    const routes = res.locals.routes;
    const settings = res.locals.settings;

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : '';

    const [rawPrograms, newsPage] = await Promise.all([
      programRepo.getAllPrograms(),
      newsRepo.getPaginatedNews({
        page,
        pageSize: 6,
        programSlug: programSlug || null,
      }),
    ]);

    const programs = rawPrograms.map((p) => localizeProgram(p, lang));
    const newsItems = newsPage.items.map((item) => localizeNews(item, lang));
    const activeProgram = programSlug
      ? programs.find((p) => p.slug === programSlug) || null
      : null;

    const switchPaths = buildSwitchPaths('news-list', {
      program: activeProgram ? activeProgram.slug : '',
      page: newsPage.page,
    });
    res.locals.switchPaths = switchPaths;

    const pageNumSuffix = newsPage.page > 1 ? ` - ${t.pageSuffix} ${newsPage.page}` : '';
    const defaultNewsTitle = settings.seo_news_title || t.newsArchiveTitle;
    const pageTitle = activeProgram
      ? `${t.newsArchiveTitleProgPrefix}: ${activeProgram.title}${pageNumSuffix}`
      : `${defaultNewsTitle}${pageNumSuffix}`;

    const meta = buildMeta({
      title: pageTitle,
      description: activeProgram
        ? lang === 'en'
          ? `Latest field reports and aid distribution updates for ${activeProgram.title} by ${settings.site_brand_sub || 'Dompet Dhuafa'}.`
          : `Kabar terkini dan laporan distribusi program ${activeProgram.title} oleh ${settings.site_brand_sub || 'Dompet Dhuafa'} untuk masyarakat Palestina.`
        : settings.seo_news_description || t.newsArchiveSub,
      canonicalPath: switchPaths[lang],
      alternates: switchPaths,
      lang,
      ogType: 'website',
      settings,
    });

    const breadcrumbs = [
      { name: t.breadcrumbHome, url: routes.home },
      { name: t.breadcrumbNews, url: routes.news },
    ];
    if (activeProgram) {
      breadcrumbs.push({
        name: activeProgram.title,
        url: `${routes.news}?program=${encodeURIComponent(activeProgram.slug)}`,
      });
    }

    res.render('public/news-list', {
      meta,
      jsonLdList: [buildOrganizationJsonLd(settings), buildBreadcrumbJsonLd(breadcrumbs)],
      activeNav: 'berita',
      programs,
      activeProgram,
      newsItems,
      pagination: {
        page: newsPage.page,
        totalPages: newsPage.totalPages,
        total: newsPage.total,
        basePath: routes.news,
        extraQuery: activeProgram ? `program=${encodeURIComponent(activeProgram.slug)}` : '',
      },
      breadcrumbs,
    });
  } catch (err) {
    next(err);
  }
}

// ---------------------------------------------------------------------------
// Handler: Detail Berita (/berita/:slug dan /en/news/:slug)
// ---------------------------------------------------------------------------
async function handleNewsDetail(req, res, next) {
  try {
    const lang = res.locals.lang;
    const t = res.locals.t;
    const routes = res.locals.routes;
    const settings = res.locals.settings;

    const slug = String(req.params.slug || '').trim();
    const rawArticle = await newsRepo.getNewsBySlug(slug);

    if (!rawArticle) {
      return next();
    }

    const [rawRelated, rawPrograms] = await Promise.all([
      newsRepo.getRelatedNews(rawArticle.id, rawArticle.program_id, 3),
      programRepo.getAllPrograms(),
    ]);

    const article = localizeNews(rawArticle, lang);
    const relatedNews = rawRelated.map((item) => localizeNews(item, lang));
    const allPrograms = rawPrograms.map((p) => localizeProgram(p, lang));

    const programDonateUrl = buildDonationUrl(rawArticle.program_donate_url, {
      medium: 'news',
      campaign: rawArticle.program_slug,
      content: String(rawArticle.id),
    });

    const switchPaths = buildSwitchPaths('news-detail', { slug: article.slug });
    res.locals.switchPaths = switchPaths;

    const meta = buildMeta({
      title: article.seo_title || article.title,
      description: article.seo_description || article.excerpt,
      canonicalPath: switchPaths[lang],
      alternates: switchPaths,
      lang,
      ogType: 'article',
      ogImage: article.cover_image,
      publishedTime: article.published_at ? new Date(article.published_at).toISOString() : null,
      modifiedTime: article.published_at ? new Date(article.published_at).toISOString() : null,
      settings,
    });

    const breadcrumbs = [
      { name: t.breadcrumbHome, url: routes.home },
      { name: t.breadcrumbNewsShort, url: routes.news },
      { name: article.title, url: routes.newsDetail(article.slug) },
    ];

    const jsonLdList = [
      buildOrganizationJsonLd(settings),
      buildBreadcrumbJsonLd(breadcrumbs),
      buildNewsArticleJsonLd(article, settings, lang),
    ];

    res.render('public/news-detail', {
      meta,
      jsonLdList,
      activeNav: 'berita',
      article,
      programDonateUrl,
      relatedNews,
      allPrograms,
      breadcrumbs,
    });
  } catch (err) {
    next(err);
  }
}

// ---------------------------------------------------------------------------
// Handler: Galeri Foto & Video (/galeri dan /en/gallery)
// ---------------------------------------------------------------------------
async function handleGallery(req, res, next) {
  try {
    const lang = res.locals.lang;
    const t = res.locals.t;
    const routes = res.locals.routes;
    const settings = res.locals.settings;

    const isVideoTab = req.query.tab === 'video';
    const tab = isVideoTab ? 'video' : 'foto';
    const tabQueryVal = isVideoTab ? 'video' : routes.photoTab;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : '';

    const [rawPrograms, photoResult, videoResult] = await Promise.all([
      programRepo.getAllPrograms(),
      photoRepo.getPaginatedPhotos({
        page: tab === 'foto' ? page : 1,
        pageSize: 9,
        programSlug: programSlug || null,
      }),
      videoRepo.getPaginatedVideos({
        page: tab === 'video' ? page : 1,
        pageSize: 6,
        programSlug: programSlug || null,
      }),
    ]);

    const programs = rawPrograms.map((p) => localizeProgram(p, lang));
    const activeProgram = programSlug
      ? programs.find((p) => p.slug === programSlug) || null
      : null;

    const photos = photoResult.items.map((photo) => ({
      ...localizePhoto(photo, lang),
      donateLink: buildPhotoDonateUrl(photo),
    }));

    const videos = videoResult.items.map((video) => ({
      ...localizeVideo(video, lang),
      donateLink: buildVideoDonateUrl(video),
    }));

    const activeResult = tab === 'video' ? videoResult : photoResult;
    const switchPaths = buildSwitchPaths('gallery', {
      tab: tab === 'video' ? 'video' : 'foto',
      program: activeProgram ? activeProgram.slug : '',
      page: activeResult.page,
    });
    res.locals.switchPaths = switchPaths;

    const baseGalleryTitle =
      settings.seo_gallery_title ||
      (tab === 'video'
        ? `${t.galleryTabVideo} - ${settings.site_name}`
        : `${t.galleryTabPhoto} - ${settings.site_name}`);
    const pageTitle = activeProgram ? `${baseGalleryTitle} (${activeProgram.title})` : baseGalleryTitle;

    const meta = buildMeta({
      title: pageTitle,
      description:
        settings.seo_gallery_description ||
        `${t.gallerySubPrefix} digital.dompetdhuafa.org ${t.gallerySubSuffix}`,
      canonicalPath: switchPaths[lang],
      alternates: switchPaths,
      lang,
      ogType: 'website',
      settings,
    });

    const breadcrumbs = [
      { name: t.breadcrumbHome, url: routes.home },
      { name: t.breadcrumbGallery, url: routes.gallery },
    ];

    const jsonLdList = [
      buildOrganizationJsonLd(settings),
      buildBreadcrumbJsonLd(breadcrumbs),
      ...(tab === 'video' ? videos.map((v) => buildVideoObjectJsonLd(v, settings, lang)) : []),
    ];

    const extraParts = [`tab=${tabQueryVal}`];
    if (activeProgram) {
      extraParts.push(`program=${encodeURIComponent(activeProgram.slug)}`);
    }

    res.render('public/gallery', {
      meta,
      jsonLdList,
      activeNav: 'galeri',
      tab,
      tabQueryVal,
      programs,
      activeProgram,
      photos,
      videos,
      photoTotal: photoResult.total,
      videoTotal: videoResult.total,
      pagination: {
        page: activeResult.page,
        totalPages: activeResult.totalPages,
        total: activeResult.total,
        basePath: routes.gallery,
        extraQuery: extraParts.join('&'),
      },
      breadcrumbs,
    });
  } catch (err) {
    next(err);
  }
}

// Indonesian Routes (Default)
router.get('/', publicPageCache, handleHome);
router.get('/berita', publicPageCache, handleNewsList);
router.get('/berita/:slug', publicPageCache, handleNewsDetail);
router.get('/galeri', publicPageCache, handleGallery);

// English Routes (/en)
router.get('/en', publicPageCache, handleHome);
router.get('/en/news', publicPageCache, handleNewsList);
router.get('/en/news/:slug', publicPageCache, handleNewsDetail);
router.get('/en/gallery', publicPageCache, handleGallery);

module.exports = router;
