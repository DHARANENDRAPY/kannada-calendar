import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { HolidayRecord } from '../types';
import { MONTHS_EN, MONTHS_KN, parseDateKey } from './kannada';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function shareHolidayWish(holiday: HolidayRecord): Promise<'shared' | 'downloaded'> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Crimson heritage background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, 1080);
  bg.addColorStop(0, '#991b1b');
  bg.addColorStop(0.55, '#7f1d1d');
  bg.addColorStop(1, '#450a0a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1080);

  // Subtle decorative golden frame
  ctx.strokeStyle = '#f5c451';
  ctx.lineWidth = 10;
  drawRoundedRect(ctx, 48, 48, 984, 984, 44);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 240, 138, 0.35)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 72, 72, 936, 936, 32);
  ctx.stroke();

  // Cream inner emblem card
  ctx.fillStyle = '#fffdf7';
  drawRoundedRect(ctx, 110, 170, 860, 700, 36);
  ctx.fill();

  // Top gold accent bar inside card
  ctx.fillStyle = '#f5c451';
  drawRoundedRect(ctx, 390, 210, 300, 10, 5);
  ctx.fill();

  // App Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#991b1b';
  ctx.font = '700 34px "Noto Sans Kannada", "Outfit", sans-serif';
  ctx.fillText('ಕನ್ನಡ ಪಂಚಾಂಗ • ಶುಭಾಶಯಗಳು', 540, 285);

  // Date pill
  const dt = parseDateKey(holiday.date);
  const dateLabel = `${dt.getDate()} ${MONTHS_KN[dt.getMonth()]} ${dt.getFullYear()} • ${dt.getDate()} ${MONTHS_EN[dt.getMonth()]}`;
  ctx.fillStyle = '#b91c1c';
  drawRoundedRect(ctx, 270, 328, 540, 62, 31);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.font = '700 28px "Noto Sans Kannada", "Outfit", sans-serif';
  ctx.fillText(dateLabel, 540, 369);

  // Main Kannada Holiday Name
  ctx.fillStyle = '#7f1d1d';
  ctx.font = '800 58px "Noto Sans Kannada", sans-serif';
  const knText = holiday.nameKn;
  if (knText.length > 18) {
    const words = knText.split(' ');
    const mid = Math.ceil(words.length / 2);
    ctx.fillText(words.slice(0, mid).join(' '), 540, 485);
    ctx.fillText(words.slice(mid).join(' '), 540, 558);
  } else {
    ctx.fillText(knText, 540, 520);
  }

  // English subtitle
  ctx.fillStyle = '#4a3225';
  ctx.font = '700 34px "Outfit", sans-serif';
  ctx.fillText(holiday.nameEn, 540, 635);

  // Greeting line
  ctx.fillStyle = '#b91c1c';
  ctx.font = '700 36px "Noto Sans Kannada", sans-serif';
  ctx.fillText('ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು! 🙏', 540, 735);

  ctx.fillStyle = '#6f5444';
  ctx.font = '500 24px "Outfit", sans-serif';
  ctx.fillText('Warm Wishes to You & Your Family', 540, 785);

  // Watermark footer
  ctx.fillStyle = '#fef08a';
  ctx.font = '700 26px "Noto Sans Kannada", "Outfit", sans-serif';
  ctx.fillText('ಕನ್ನಡ ಪಂಚಾಂಗ • Kannada Calendar App', 540, 946);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), 'image/png');
  });

  const fileName = `${holiday.date}-kannada-wish.png`;
  const shareText = `${holiday.nameKn} (${holiday.nameEn}) — ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು! 🙏\n\nDownload ಕನ್ನಡ ಪಂಚಾಂಗ:\nhttps://play.google.com/store/apps/details?id=in.kannadacalendar.app`;

  // Native Android: save PNG to Cache directory and open real Android Share Sheet (WhatsApp, etc.)
  if (Capacitor.isNativePlatform()) {
    const dataUrl = canvas.toDataURL('image/png');
    const base64Data = dataUrl.split(',')[1];
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({
      title: holiday.nameKn,
      text: shareText,
      files: [saved.uri],
      dialogTitle: 'Share Greeting Card',
    });
    return 'shared';
  }

  const file = new File([blob], fileName, { type: 'image/png' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({
      title: holiday.nameKn,
      text: shareText,
      files: [file],
    });
    return 'shared';
  }

  if (navigator.share) {
    await navigator.share({
      title: holiday.nameKn,
      text: shareText,
    });
    return 'shared';
  }

  // Fallback: download PNG
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'downloaded';
}
