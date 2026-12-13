import type { APIRoute } from 'astro';
import { profile } from '../content';
import { publicAddress } from '../public-address';

const escape = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([;,])/g, '\\$1');

export const GET: APIRoute = ({ site }) => {
  const vcard = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escape(profile.displayName.last)};${escape(profile.displayName.first)};;;`,
    `FN:${escape(profile.name)}`,
    `EMAIL;TYPE=INTERNET:${escape(profile.email)}`,
    `URL:${publicAddress(site)}`,
    'END:VCARD',
    '',
  ].join('\r\n');
  return new Response(vcard, { headers: { 'Content-Type': 'text/vcard; charset=utf-8' } });
};
