// Checked against the sources below on 23 December 2026. Numbers change:
// re-check them before each release and update CHECKED_ON.
export const CHECKED_ON = '23 December 2026';

const call = (name, number, note) => ({ type: 'call', name, number, note });
const text = (name, number, note, body) => ({ type: 'text', name, number, note, body });
const web = (name, url, note) => ({ type: 'web', name, url, note });

const FINDER = web('Find A Helpline', 'https://findahelpline.com', 'Free, confidential helplines in more than 175 countries');

export const COUNTRIES = {
  IN: {
    name: 'India', emergency: '112',
    crisis: [
      call('Tele MANAS', '14416', 'Free, 24 hours, in around 20 Indian languages'),
      call('Tele MANAS, second number', '1800-891-4416', 'Free, 24 hours'),
    ],
    abuse: [call('Women Helpline', '181', 'National helpline'), call('NCW Women Helpline', '14490', '24 hours'), call('Childline', '1098', 'For anyone under 18')],
    young: call('Childline', '1098', 'For anyone under 18'),
    sources: ['https://iitk.ac.in/counsel/TeleManas.php', 'https://jipmer.edu.in/Tele-MANAS', 'https://www.ncw.gov.in/other-useful-helplines/'],
  },
  US: {
    name: 'United States', emergency: '911',
    crisis: [
      call('988 Suicide & Crisis Lifeline', '988', 'Free, 24 hours'),
      text('988 by text', '988', 'Free, 24 hours'),
      web('988 online chat', 'https://988lifeline.org', '24 hours'),
    ],
    abuse: [call('National Domestic Violence Hotline', '1-800-799-7233', ''), text('Domestic Violence Hotline by text', '88788', 'Text START', 'START')],
    sources: ['https://www.samhsa.gov/mental-health/988/key-messages', 'https://www.healthline.com/health/domestic-violence-resource-guide'],
  },
  GB: {
    name: 'United Kingdom', emergency: '999',
    crisis: [
      call('Samaritans', '116 123', 'Free, 24 hours'),
      text('Shout', '85258', 'Text SHOUT, 24 hours', 'SHOUT'),
      call('NHS 111', '111', 'Urgent mental health help, 24 hours'),
    ],
    abuse: [call('National Domestic Abuse Helpline', '0808 2000 247', 'For women, free, 24 hours'), call("Men's Advice Line", '0808 801 0327', 'For men')],
    young: call('Childline', '0800 1111', 'For anyone under 19'),
    sources: ['https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/behaviours/help-for-suicidal-thoughts/', 'https://www.domesticabusecommissioner.uk/?p=3260'],
  },
  CA: {
    name: 'Canada', emergency: '911',
    crisis: [call('9-8-8 Suicide Crisis Helpline', '988', '24 hours'), text('9-8-8 by text', '988', '24 hours')],
    abuse: [web('Find A Helpline', 'https://findahelpline.com', 'Choose Canada, then domestic violence')],
    sources: ['https://988.ca/get-help/help-right-now'],
  },
  AU: {
    name: 'Australia', emergency: '000',
    crisis: [
      call('Lifeline', '13 11 14', '24 hours'),
      text('Lifeline by text', '0477 13 11 14', '24 hours'),
      call('13YARN', '13 92 76', 'For Aboriginal and Torres Strait Islander people, 24 hours'),
    ],
    abuse: [call('1800RESPECT', '1800 737 732', '24 hours')],
    sources: ['https://www.lifeline.org.au/get-help/services/crisis-support', 'https://healthdirect.gov.au/mental-health-helplines'],
  },
  NZ: {
    name: 'New Zealand', emergency: '111',
    crisis: [call('1737', '1737', 'Free, a trained counsellor, any time'), text('1737 by text', '1737', 'Free, any time')],
    abuse: [call('Are You OK family violence line', '0800 456 450', '24 hours')],
    sources: ['https://www.mentalhealth.org.nz/helplines'],
  },
  IE: {
    name: 'Ireland', emergency: '112',
    crisis: [call('Samaritans', '116 123', 'Free, 24 hours'), text('Text About It', '50808', 'Text HELLO, 24 hours', 'HELLO')],
    abuse: [call("Women's Aid", '1800 341 900', ''), call("Men's Aid", '01 554 3811', '')],
    sources: ['https://www2.hse.ie/mental-health/services-support/get-urgent-help/', 'https://www.cso.ie/en/supportservices'],
  },
  XX: {
    name: 'Somewhere else', emergency: null,
    crisis: [FINDER, web('IASP crisis centres', 'https://www.iasp.info/crisis-centres/', 'International directory')],
    abuse: [FINDER],
    sources: ['https://findahelpline.com', 'https://www.iasp.info/crisis-centres/'],
  },
};

export function helpFor(code) {
  const c = COUNTRIES[code] || COUNTRIES.XX;
  return { code: COUNTRIES[code] ? code : 'XX', ...c, crisis: c === COUNTRIES.XX ? c.crisis : [...c.crisis, FINDER] };
}

// Uses only the time zone the browser already knows. Nothing is looked up.
export function guessCountry(tz, lang = '') {
  const z = tz || '';
  if (/^Asia\/(Kolkata|Calcutta)$/.test(z)) return 'IN';
  if (z === 'Europe/London' || z === 'Europe/Belfast') return 'GB';
  if (z === 'Europe/Dublin') return 'IE';
  if (/^Australia\//.test(z)) return 'AU';
  if (/^Pacific\/(Auckland|Chatham)$/.test(z)) return 'NZ';
  if (/^America\/(Toronto|Vancouver|Montreal|Winnipeg|Edmonton|Halifax|St_Johns|Regina|Moncton|Whitehorse|Yellowknife|Iqaluit|Thunder_Bay|Glace_Bay|Goose_Bay)$/.test(z)) return 'CA';
  if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Indiana\/.*|Kentucky\/.*|North_Dakota\/.*|Menominee|Nome|Sitka)$/.test(z) || z === 'Pacific/Honolulu') return 'US';
  const region = (lang.match(/-([A-Z]{2})\b/) || [])[1];
  // A language setting alone is weak: en-US is a default almost everywhere.
  return region && region !== 'US' && COUNTRIES[region] ? region : 'XX';
}

export function hrefFor(item) {
  const digits = (item.number || '').replace(/[^\d+]/g, '');
  if (item.type === 'call') return 'tel:' + digits;
  if (item.type === 'text') return 'sms:' + digits + (item.body ? '?&body=' + encodeURIComponent(item.body) : '');
  return item.url;
}
