import type { APIRoute } from 'astro';
import qrcode from 'qrcode-generator';
import { publicAddress } from '../public-address';

export const GET: APIRoute = ({ site }) => {
  const qr = qrcode(0, 'M');
  qr.addData(publicAddress(site));
  qr.make();
  return new Response(qr.createSvgTag({ cellSize: 8, margin: 32, scalable: true }), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' },
  });
};
