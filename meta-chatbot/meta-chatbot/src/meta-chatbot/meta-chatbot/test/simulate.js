// Simulates conversations locally — no Meta or Google account needed.
// Run: npm test
const fs = require('fs');
const os = require('os');
const path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-test-'));

const store = require('../src/store');
const { createBot, commentReplyText } = require('../src/bot');
const config = require('../config');

const fakeDrive = {
  async shareFile(fileId, email) {
    if (email.endsWith('@yahoo.com')) return { ok: false, reason: 'not_google' };
    return { ok: true, link: `https://drive.google.com/drive/folders/${fileId}` };
  },
};
const bot = createBot({ store, drive: fakeDrive, ai: { answer: async () => null } });

let failures = 0;
async function say(user, text, expect, extra = {}) {
  const replies = await bot.handle({ userId: user, platform: 'messenger', text, ...extra });
  const out = replies.join('\n---\n');
  console.log(`\n👤 ${user}: ${text || '[image]'}\n🤖 ${out.replace(/\n/g, '\n   ')}`);
  if (expect !== undefined && !out.includes(expect)) { failures++; console.log(`   ❌ expected to contain: "${expect}"`); }
}

(async () => {
  console.log('=== Comment private reply ===\n' + commentReplyText());

  console.log('\n=== Client asks price, picks LAC ===');
  await say('a', 'hm po', '6️⃣');
  await say('a', '1', '₱199');
  await say('a', 'legit ba?', 'legit');
  await say('a', 'juan@yahoo.com', 'GMAIL');
  await say('a', 'juan.dc@gmail.com po', '1LlbyQhwEKM_qDFxFnFzTf64as-1X0k1w');
  await say('a', 'juan.dc@gmail.com', 'already have access');
  await say('a', '6', 'ITEM ANALYSIS');
  await say('a', 'juan.dc@gmail.com', '1WQgTBjYBSFH9PI_R-Juo_oz4yI0s_sj7');

  console.log('\n=== Per-grade ARAL PowerPoint ===');
  await say('b', 'magkano po ung aral powerpoint?', 'Which grade');
  await say('b', '4', 'Grade 4');
  await say('b', 'ana@gmail.com', '1CV9xKJBW8EnzT-_1ZHDZ0C2A_RCMOfDb');

  console.log('\n=== Mentions grade directly ===');
  await say('c', 'meron ba kayo grade 9 ppt?', 'Grade 9');
  await say('c', 'cora@gmail.com', '1w5OZNirVlqMg8CZiqrSS0nwRArLqRh-h');

  console.log('\n=== Sends email before choosing ===');
  await say('d', 'hello', '6️⃣');
  await say('d', 'dina@gmail.com', '6️⃣');
  await say('d', '3', 'PAYMENT OPTIONS');
  await say('d', 'paid na po dina@gmail.com', '1_NVByte2xv8TqQTzsibOGmNf1dKnK1P7');

  console.log('\n=== Keyword pick: master teacher ===');
  await say('e', 'pmes master teacher po', 'Master Teacher');
  await say('e', 'eve@gmail.com', '1kuZW1QK2YpFZjj4y7IMjR5OS2-s8j6-v');

  console.log('\n=== LAC for MT (10 topics) ===');
  await say('h', 'hm po LAC for MT?', 'LAC for MT (10 Topics)');
  await say('h', 'hana@gmail.com', '1p00m6FO2xRsJibqMncFW6_XOuv7gs9E5');
  await say('i', 'meron kayo 10 topics na lac?', 'LAC for MT');
  await say('j', 'lac session for master teacher po', 'LAC for MT');
  await say('k', 'lac po magkano', 'All About LAC');
  await say('l', 'pmes master teacher', 'PMES (Master Teacher)');

  console.log('\n=== Human handoff ===');
  await say('f', 'admin po pls', 'team member');
  await say('f', 'hello?', '');

  console.log('\n=== Payment proof mode ===');
  config.requirePaymentProof = true;
  await say('g', '2', 'SCREENSHOT');
  await say('g', 'gina@gmail.com', 'screenshot first');
  await say('g', '', '1kuZW1QK2YpFZjj4y7IMjR5OS2-s8j6-v', { hasImage: true });
  config.requirePaymentProof = false;

  const rows = fs.readFileSync(store.SALES_FILE, 'utf8').trim().split('\n').length - 1;
  console.log(`\nSales log rows: ${rows}`);
  if (rows !== 8) { failures++; console.log('   ❌ expected 8 sales'); }

  console.log(failures ? `\n❌ ${failures} check(s) failed` : '\n✅ All checks passed');
  setTimeout(() => process.exit(failures ? 1 : 0), 300);
})();
