import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const modeArg = args.find((a) => a.startsWith('--mode='));
const mode = modeArg ? modeArg.split('=')[1] : 'rashi';
const dryRun = args.includes('--dry-run');

const RASHI_META = {
  mesha: { kn: 'ಮೇಷ', symbol: '♈' },
  vrishabha: { kn: 'ವೃಷಭ', symbol: '♉' },
  mithuna: { kn: 'ಮಿಥುನ', symbol: '♊' },
  karka: { kn: 'ಕರ್ಕಾಟಕ', symbol: '♋' },
  simha: { kn: 'ಸಿಂಹ', symbol: '♌' },
  kanya: { kn: 'ಕನ್ಯಾ', symbol: '♍' },
  tula: { kn: 'ತುಲಾ', symbol: '♎' },
  vrishchika: { kn: 'ವೃಶ್ಚಿಕ', symbol: '♏' },
  dhanu: { kn: 'ಧನು', symbol: '♐' },
  makara: { kn: 'ಮಕರ', symbol: '♑' },
  kumbha: { kn: 'ಕುಂಭ', symbol: '♒' },
  meena: { kn: 'ಮೀನ', symbol: '♓' },
};

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function getIstDateKey(offsetDays = 0) {
  const nowIst = new Date(Date.now() + 5.5 * 60 * 60 * 1000 + offsetDays * 86_400_000);
  return nowIst.toISOString().slice(0, 10);
}

async function getAccessToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const unsigned = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const signature = base64Url(signer.sign(serviceAccount.private_key));
  const jwt = `${unsigned}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });
  if (!res.ok) {
    throw new Error(`OAuth token exchange failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

async function sendTopicMessage(projectId, accessToken, { topic, title, body, channelId, data }) {
  const payload = {
    message: {
      topic,
      notification: { title, body },
      data: data || {},
      android: {
        priority: 'NORMAL',
        ttl: '43200s',
        notification: {
          channel_id: channelId,
          default_sound: true,
          default_vibrate_timings: true,
        },
      },
    },
  };

  if (dryRun) {
    console.log(`[DRY RUN] topic=${topic} channel=${channelId} | ${title} — ${body}`);
    return;
  }

  const url = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`FCM send failed for topic=${topic} (${res.status}): ${await res.text()}`);
  }
  console.log(`[FCM] Sent topic=${topic} -> OK`);
}

function buildMessages() {
  if (mode === 'rashi') {
    const file = path.join(ROOT, 'public', 'data', 'rashi-daily.json');
    const json = JSON.parse(fs.readFileSync(file, 'utf-8'));
    const todayKey = getIstDateKey(0);
    const messages = [];
    for (const [rashiId, reading] of Object.entries(json.readings || {})) {
      const meta = RASHI_META[rashiId];
      if (!meta || !reading?.messageKn) continue;
      messages.push({
        topic: `rashi_${rashiId}`,
        channelId: 'daily_panchanga',
        title: `${meta.symbol} ಇಂದಿನ ${meta.kn} ರಾಶಿ ಭವಿಷ್ಯ`,
        body: `${reading.messageKn} ಅದೃಷ್ಟ ಸಂಖ್ಯೆ: ${reading.luckyNumber} • ಬಣ್ಣ: ${reading.luckyColorKn}`,
        data: { kind: 'daily_rashi', date: json.date || todayKey, rashiId },
      });
    }
    return messages;
  }

  if (mode === 'festival') {
    const file = path.join(ROOT, 'public', 'data', 'calendar-db.json');
    const json = JSON.parse(fs.readFileSync(file, 'utf-8'));
    const tomorrowKey = getIstDateKey(1);
    const matches = (json.holidays || []).filter((h) => h.date === tomorrowKey);
    if (matches.length === 0) {
      console.log(`[FCM] No festivals on ${tomorrowKey} (tomorrow IST). Nothing to send.`);
      return [];
    }
    const namesKn = matches.map((h) => h.nameKn).join(' & ');
    const namesEn = matches.map((h) => h.nameEn).join(' & ');
    const solemnRe = /good friday|muharram|ashura|martyr|shradh|death/i;
    const isSolemn = matches.some((h) => solemnRe.test(h.nameEn || ''));
    return [
      {
        topic: 'festivals',
        channelId: 'festival_alerts',
        title: `ನಾಳೆ: ${namesKn}`,
        body: isSolemn
          ? `${namesEn}`
          : `${namesEn} • ವಿವರಗಳಿಗಾಗಿ ತೆರೆಯಿರಿ.`,
        data: { kind: 'festival_eve', date: tomorrowKey },
      },
    ];
  }

  throw new Error(`Unknown --mode=${mode}. Use --mode=rashi or --mode=festival.`);
}

async function main() {
  const messages = buildMessages();
  if (messages.length === 0) return;

  if (dryRun) {
    for (const msg of messages) {
      await sendTopicMessage('dry-run', '', msg);
    }
    console.log(`[DRY RUN] Prepared ${messages.length} message(s) for mode=${mode}.`);
    return;
  }

  const rawSa = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!rawSa || !rawSa.trim()) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT secret is missing. Add it in GitHub Repo Settings -> Secrets -> Actions.');
  }

  const serviceAccount = JSON.parse(rawSa);
  const projectId = serviceAccount.project_id;
  if (!projectId || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT JSON is missing project_id, client_email, or private_key.');
  }

  const accessToken = await getAccessToken(serviceAccount);
  for (const msg of messages) {
    await sendTopicMessage(projectId, accessToken, msg);
  }
  console.log(`[FCM] Completed mode=${mode}: sent ${messages.length} topic push(es).`);
}

main().catch((err) => {
  console.error('[FCM] Error:', err);
  process.exit(1);
});
