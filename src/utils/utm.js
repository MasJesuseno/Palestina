'use strict';

const env = require('../config/env');

const DEFAULT_DONATION_BASE = env.donationBaseUrl || 'https://digital.dompetdhuafa.org';
const ALLOWED_DONATION_HOST = 'digital.dompetdhuafa.org';

/**
 * Bangun URL donasi resmi ke https://digital.dompetdhuafa.org dengan query UTM otomatis.
 *
 * @param {string} rawUrl - URL target donasi (path/URL digital.dompetdhuafa.org)
 * @param {object} params
 * @param {string} params.medium - utm_medium (contoh: 'photo', 'video', 'program', 'hero', 'news')
 * @param {string} params.campaign - utm_campaign (slug program)
 * @param {string|number} [params.content] - utm_content (id media atau penanda penempatan)
 * @param {string} [params.source='microsite_palestina'] - utm_source
 * @returns {string}
 */
function buildDonationUrl(rawUrl, { medium, campaign, content, source = 'microsite_palestina' } = {}) {
  let target;
  try {
    const candidate = rawUrl && String(rawUrl).trim() ? String(rawUrl).trim() : DEFAULT_DONATION_BASE;
    const parsed = candidate.startsWith('/')
      ? new URL(candidate, DEFAULT_DONATION_BASE)
      : new URL(candidate);

    // Pastikan seluruh link donasi selalu mengarah ke portal resmi digital.dompetdhuafa.org
    if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== ALLOWED_DONATION_HOST) {
      target = new URL(DEFAULT_DONATION_BASE);
    } else {
      target = parsed;
    }
  } catch {
    target = new URL(DEFAULT_DONATION_BASE);
  }

  target.searchParams.set('utm_source', source || 'microsite_palestina');
  if (medium) {
    target.searchParams.set('utm_medium', String(medium));
  }
  if (campaign) {
    target.searchParams.set('utm_campaign', String(campaign));
  }
  if (content !== undefined && content !== null && String(content).trim() !== '') {
    target.searchParams.set('utm_content', String(content));
  }

  return target.toString();
}

/**
 * Helper khusus Galeri Foto:
 * utm_source=microsite_palestina&utm_medium=photo&utm_campaign=<slug_program>&utm_content=<id_media>
 */
function buildPhotoDonateUrl(photo) {
  return buildDonationUrl(photo.donate_url || photo.program_donate_url, {
    medium: 'photo',
    campaign: photo.program_slug || 'program-palestina',
    content: String(photo.id),
  });
}

/**
 * Helper khusus Galeri Video:
 * utm_source=microsite_palestina&utm_medium=video&utm_campaign=<slug_program>&utm_content=<id_media>
 */
function buildVideoDonateUrl(video) {
  return buildDonationUrl(video.donate_url || video.program_donate_url, {
    medium: 'video',
    campaign: video.program_slug || 'program-palestina',
    content: String(video.id),
  });
}

module.exports = {
  DEFAULT_DONATION_BASE,
  ALLOWED_DONATION_HOST,
  buildDonationUrl,
  buildPhotoDonateUrl,
  buildVideoDonateUrl,
};
