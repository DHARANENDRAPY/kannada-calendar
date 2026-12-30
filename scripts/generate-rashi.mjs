import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'public', 'data', 'rashi-daily.json');

const RASHIS = [
  { id: 'mesha', colorsKn: ['ಕೆಂಪು', 'ಕಿತ್ತಳೆ'], colorsEn: ['Red', 'Orange'], luckyNumbers: [9, 1, 8] },
  { id: 'vrishabha', colorsKn: ['ಬಿಳಿ', 'ಹಸಿರು'], colorsEn: ['White', 'Green'], luckyNumbers: [6, 2, 7] },
  { id: 'mithuna', colorsKn: ['ಹಸಿರು', 'ಹಳದಿ'], colorsEn: ['Green', 'Yellow'], luckyNumbers: [5, 3, 9] },
  { id: 'karka', colorsKn: ['ಬಿಳಿ', 'ಕೆನೆ'], colorsEn: ['White', 'Cream'], luckyNumbers: [2, 7, 4] },
  { id: 'simha', colorsKn: ['ಬಂಗಾರ', 'ಕಿತ್ತಳೆ'], colorsEn: ['Gold', 'Orange'], luckyNumbers: [1, 5, 9] },
  { id: 'kanya', colorsKn: ['ಹಸಿರು', 'ನೀಲಿ'], colorsEn: ['Green', 'Blue'], luckyNumbers: [5, 6, 3] },
  { id: 'tula', colorsKn: ['ಗುಲಾಬಿ', 'ಬಿಳಿ'], colorsEn: ['Pink', 'White'], luckyNumbers: [6, 7, 2] },
  { id: 'vrishchika', colorsKn: ['ಕೆಂಪು', 'ಕಂದು'], colorsEn: ['Red', 'Maroon'], luckyNumbers: [9, 4, 8] },
  { id: 'dhanu', colorsKn: ['ಹಳದಿ', 'ಕೇಸರಿ'], colorsEn: ['Yellow', 'Saffron'], luckyNumbers: [3, 9, 1] },
  { id: 'makara', colorsKn: ['ನೀಲಿ', 'ಕಪ್ಪು'], colorsEn: ['Blue', 'Grey'], luckyNumbers: [8, 4, 6] },
  { id: 'kumbha', colorsKn: ['ಆಕಾಶ ನೀಲಿ', 'ನೇರಳೆ'], colorsEn: ['Sky Blue', 'Purple'], luckyNumbers: [8, 7, 3] },
  { id: 'meena', colorsKn: ['ಹಳದಿ', 'ಬಂಗಾರ'], colorsEn: ['Yellow', 'Gold'], luckyNumbers: [3, 2, 7] },
];

const MESSAGES_KN = [
  'ಕೆಲಸದ ಸ್ಥಳದಲ್ಲಿ ನಿಮ್ಮ ಶ್ರಮಕ್ಕೆ ಮೆಚ್ಚುಗೆ ಸಿಗಲಿದೆ. ಕುಟುಂಬದೊಂದಿಗೆ ಸಂತೋಷದ ಸಮಯ ಕಳೆಯಿರಿ.',
  'ಹಣಕಾಸಿನ ವಿಷಯಗಳಲ್ಲಿ ಇಂದು ಶುಭ ದಿನ. ಅನಗತ್ಯ ಖರ್ಚುಗಳನ್ನು ನಿಯಂತ್ರಿಸಿದರೆ ಉತ್ತಮ ಲಾಭ.',
  'ಹೊಸ ಯೋಜನೆಗಳನ್ನು ಆರಂಭಿಸಲು ಅನುಕೂಲಕರ ದಿನ. ಹಿರಿಯರ ಆಶೀರ್ವಾದ ನಿಮ್ಮೊಂದಿಗಿರಲಿದೆ.',
  'ಆರೋಗ್ಯದ ಕಡೆ ಸ್ವಲ್ಪ ಗಮನ ನೀಡಿ. ಧ್ಯಾನ ಮತ್ತು ಶಾಂತ ಮನಸ್ಸು ನಿಮಗೆ ಶಕ್ತಿ ನೀಡುತ್ತದೆ.',
  'ಸ್ನೇಹಿತರಿಂದ ಶುಭ ಸುದ್ದಿ ಬರುವ ಸಾಧ್ಯತೆ ಇದೆ. ಮಾತುಕತೆಯಲ್ಲಿ ಸಂಯಮ ವಹಿಸಿ.',
  'ವ್ಯಾಪಾರ ಮತ್ತು ಉದ್ಯೋಗದಲ್ಲಿ ಪ್ರಗತಿಯ ಲಕ್ಷಣಗಳಿವೆ. ಧೈರ್ಯವಾಗಿ ಮುಂದುವರಿಯಿರಿ.',
  'ಕುಟುಂಬದಲ್ಲಿ ಶುಭ ಕಾರ್ಯಗಳ ಬಗ್ಗೆ ಚರ್ಚೆ ನಡೆಯಲಿದೆ. ಮನಸ್ಸಿಗೆ ನೆಮ್ಮದಿ ದೊರೆಯುತ್ತದೆ.',
  'ಪ್ರಯಾಣ ಯೋಗವಿದೆ, ಎಚ್ಚರಿಕೆಯಿಂದಿರಿ. ದೇವರ ದರ್ಶನದಿಂದ ಆತ್ಮವಿಶ್ವಾಸ ಹೆಚ್ಚುತ್ತದೆ.',
  'ಬಾಕಿ ಇದ್ದ ಕೆಲಸಗಳು ಇಂದು ಪೂರ್ಣಗೊಳ್ಳಲಿವೆ. ನಿಮ್ಮ ನಿರ್ಧಾರಗಳು ಸರಿಯಾದ ದಿಕ್ಕಿನಲ್ಲಿರುತ್ತವೆ.',
  'ವಿದ್ಯಾರ್ಥಿಗಳು ಮತ್ತು ಯುವಕರಿಗೆ ಉತ್ತಮ ದಿನ. ಏಕಾಗ್ರತೆಯಿಂದ ಯಶಸ್ಸು ಖಚಿತ.',
  'ಪ್ರೀತಿಪಾತ್ರರೊಂದಿಗೆ ಉತ್ತಮ ಬಾಂಧವ್ಯ ವೃದ್ಧಿಸುತ್ತದೆ. ಸಣ್ಣ ಉಡುಗೊರೆ ಸಂತೋಷ ತರಲಿದೆ.',
  'ಆಧ್ಯಾತ್ಮಿಕ ಚಿಂತನೆಯಲ್ಲಿ ಮನಸ್ಸು ನೆಲೆಸಲಿದೆ. ದಾನ ಧರ್ಮಗಳಿಂದ ಮನಃಶಾಂತಿ ಸಿಗುತ್ತದೆ.',
  'ಇಂದು ನಿಮ್ಮ ಮಾತುಗಳಿಗೆ ಹೆಚ್ಚಿನ ಬೆಲೆ ಸಿಗಲಿದೆ. ಸಹೋದ್ಯೋಗಿಗಳ ಸಹಕಾರ ಲಭಿಸುತ್ತದೆ.',
  'ಮನೆ ಮತ್ತು ಆಸ್ತಿ ಸಂಬಂಧಿತ ವಿಷಯಗಳಲ್ಲಿ ಶುಭ ಫಲ ನಿರೀಕ್ಷಿಸಬಹುದು. ತಾಳ್ಮೆಯಿಂದ ನಿರ್ಧಾರ ತೆಗೆದುಕೊಳ್ಳಿ.',
  'ಸೃಜನಾತ್ಮಕ ಕೆಲಸಗಳಲ್ಲಿ ಆಸಕ್ತಿ ಹೆಚ್ಚುತ್ತದೆ. ಹೊಸ ಕೌಶಲ್ಯ ಕಲಿಯಲು ಉತ್ತಮ ಸಮಯ.',
  'ದಿನದ ಆರಂಭದಲ್ಲಿ ಸಣ್ಣ ಅಡೆತಡೆ ಇದ್ದರೂ ಸಂಜೆಗೆ ಎಲ್ಲವೂ ಸುಗಮವಾಗಲಿದೆ.',
  'ಹಳೆಯ ಸ್ನೇಹಿತರ ಭೇಟಿ ಮನಸ್ಸಿಗೆ ಉಲ್ಲಾಸ ನೀಡುತ್ತದೆ. ಹಣ ಉಳಿತಾಯಕ್ಕೆ ಗಮನ ಕೊಡಿ.',
  'ಆಹಾರ ಮತ್ತು ವಿಶ್ರಾಂತಿಯಲ್ಲಿ ಶಿಸ್ತು ಪಾಲಿಸಿ. ಪ್ರೀತಿಪಾತ್ರರ ಸಲಹೆ ಉಪಯುಕ್ತವಾಗಲಿದೆ.',
  'ಉದ್ಯೋಗದಲ್ಲಿ ಹೊಸ ಜವಾಬ್ದಾರಿಗಳು ಬರಬಹುದು. ಆತ್ಮವಿಶ್ವಾಸದಿಂದ ಎದುರಿಸಿ.',
  'ಪೂಜೆ ಮತ್ತು ಪ್ರಾರ್ಥನೆಯಿಂದ ಮನಸ್ಸಿಗೆ ಹೊಸ ಹುಮ್ಮಸ್ಸು ದೊರೆಯುತ್ತದೆ.',
  'ವ್ಯಾಪಾರಸ್ಥರಿಗೆ ಹೊಸ ಗ್ರಾಹಕರ ಪರಿಚಯವಾಗಲಿದೆ. ವ್ಯವಹಾರದಲ್ಲಿ ಪಾರದರ್ಶಕತೆ ಕಾಪಾಡಿ.',
  'ಸಹನೆ ಮತ್ತು ಕಠಿಣ ಪರಿಶ್ರಮದಿಂದ ಅಂದುಕೊಂಡ ಗುರಿ ಸಾಧಿಸುವಿರಿ.',
  'ಮಕ್ಕಳ ಪ್ರಗತಿ ನಿಮಗೆ ಹೆಮ್ಮೆ ತರುತ್ತದೆ. ಸಂಜೆ ದೇವಾಲಯ ಭೇಟಿ ಶುಭಕರ.',
  'ಸಣ್ಣ ವಿಚಾರಗಳಿಗೆ ಚಿಂತಿಸಬೇಡಿ; ನಿಮ್ಮ ಸಕಾರಾತ್ಮಕ ಚಿಂತನೆ ಯಶಸ್ಸು ತರುತ್ತದೆ.',
];

const MESSAGES_EN = [
  'Your hard work at the workplace will be appreciated. Spend joyful time with family.',
  'A favorable day for finances. Controlling unnecessary spending will bring good gains.',
  'Auspicious day to start new plans. Blessings of elders will support your steps.',
  'Pay gentle attention to health. Calmness and prayer will restore your energy.',
  'Good news from a friend is likely. Keep patience and warmth in conversations.',
  'Signs of progress appear in business and career. Move ahead with confidence.',
  'Positive family discussions bring peace of mind and renewed motivation.',
  'Travel is possible — stay mindful. Visiting a temple will boost your confidence.',
  'Pending tasks will wrap up today. Your decisions are moving in the right direction.',
  'A productive day for students and learners. Focused effort brings sure success.',
  'Bonds with loved ones grow warmer today. A small kind gesture brings big smiles.',
  'A peaceful day for reflection and gratitude. Helping others brings inner harmony.',
  'Your words carry weight today. Expect smooth cooperation from colleagues.',
  'Positive progress on home and property matters. Take decisions patiently.',
  'Creativity runs high today — a great time to learn a new skill.',
  'Minor morning delays will clear up smoothly by evening.',
  'Meeting an old friend lifts your spirits. Keep an eye on savings.',
  'Maintain steady rest and diet. Advice from loved ones will help.',
  'New responsibilities may arrive at work. Embrace them with confidence.',
  'Prayer and quiet reflection bring fresh clarity and energy.',
  'Business owners may connect with new clients. Keep dealings transparent.',
  'Patience and steady effort will carry you toward your goal.',
  'Family achievements bring pride and joy. An evening temple visit feels grounding.',
  'Let go of small worries — a positive mindset opens the right doors.',
];

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 33 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

// Compute current IST date (YYYY-MM-DD)
const nowIst = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
const dateKey = nowIst.toISOString().slice(0, 10);

const readings = {};
for (const r of RASHIS) {
  const seed = hashStr(`${dateKey}_${r.id}`);
  const msgIdx = seed % MESSAGES_KN.length;
  const colorIdx = seed % r.colorsKn.length;
  const numIdx = (seed >> 2) % r.luckyNumbers.length;
  readings[r.id] = {
    date: dateKey,
    rashiId: r.id,
    messageKn: MESSAGES_KN[msgIdx],
    messageEn: MESSAGES_EN[msgIdx],
    luckyColorKn: r.colorsKn[colorIdx],
    luckyColorEn: r.colorsEn[colorIdx],
    luckyNumber: r.luckyNumbers[numIdx],
    score: 3 + (seed % 3),
  };
}

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(
  OUT_PATH,
  JSON.stringify({ date: dateKey, updatedAt: new Date().toISOString(), readings }, null, 2),
  'utf-8'
);

console.log(`[generate-rashi] Generated daily Rashi data for ${dateKey} -> ${path.relative(ROOT, OUT_PATH)}`);
