require('dotenv').config();
const crypto = require('crypto');
const express = require('express');

const config = require('../config');
const store = require('./store');
const drive = require('./drive');
const ai = require('./ai');
const meta = require('./meta');
const { createBot, commentReplyText } = require('./bot');

const notifyAdmin = async (text) => {
  console.log('[admin]', text);
  if (process.env.ADMIN_PSID) await meta.sendText(process.env.ADMIN_PSID, text).catch(() => {});
};

const bot = createBot({ store, drive, ai, notifyAdmin });
const app = express();

// Keep raw body to verify Meta's signature
app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }));

function validSignature(req) {
  if (!process.env.APP_SECRET) return true; // allow during local testing
  const sig = req.get('x-hub-signature-256') || '';
  const expected = 'sha256=' + crypto.createHmac('sha256', process.env.APP_SECRET).update(req.rawBody || '').digest('hex');
  return sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

app.get('/', (_req, res) => res.send('Chatbot is running ✅'));

// Webhook verification (Meta calls this once when you set the webhook URL)
app.get('/webhook', (req, res) => {
  if (req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === process.env.VERIFY_TOKEN) {
    console.log('[webhook] Facebook verification OK');
    return res.status(200).send(req.query['hub.challenge']);
  }
  console.warn('[webhook] verification FAILED (verify token does not match VERIFY_TOKEN)');
  res.sendStatus(403);
});

app.post('/webhook', (req, res) => {
  const b = req.body || {};
  console.log(`[webhook] POST object=${b.object} entries=${(b.entry || []).length}`);
  if (!validSignature(req)) {
    console.warn('[webhook] REJECTED: signature does not match. Check that APP_SECRET in Render is the App Secret of this Facebook app.');
    return res.sendStatus(401);
  }
  res.sendStatus(200); // answer Meta fast, process after
  processWebhook(req.body).catch((err) => console.error('Webhook error:', err));
});

async function processWebhook(body) {
  const platform = body.object === 'instagram' ? 'instagram' : 'messenger';
  if (!['page', 'instagram'].includes(body.object)) return;

  for (const entry of body.entry || []) {
    // ---- Direct messages ----
    for (const ev of entry.messaging || []) {
      const msg = ev.message;

      // Echo = a message sent FROM the page. If a human sent it from the inbox,
      // pause the bot for that client so it doesn't talk over them.
      if (msg?.is_echo) {
        const fromOurApp = process.env.META_APP_ID && String(msg.app_id) === String(process.env.META_APP_ID);
        if (!fromOurApp && ev.recipient?.id) {
          store.updateUser(ev.recipient.id, { pausedUntil: Date.now() + config.humanPauseHours * 3600e3 });
        }
        continue;
      }

      const userId = ev.sender?.id;
      if (!userId || store.alreadySeen(msg?.mid)) continue;

      let text = msg?.text || msg?.quick_reply?.payload || '';
      if (ev.postback) text = ev.postback.payload || ev.postback.title || '';
      const hasImage = (msg?.attachments || []).some((a) => a.type === 'image');
      if (!text && !hasImage) continue;

      store.updateUser(userId, { platform });
      await meta.typing(userId).catch(() => {});
      console.log(`[message] from ${userId}: ${text ? text.slice(0, 60) : '[image]'}`);
      const replies = await bot.handle({ userId, platform, text, hasImage });
      console.log(`[reply] ${replies.length} message(s) to ${userId}`);
      for (const r of replies) await meta.sendText(userId, r);
    }

    // ---- Comments on your Facebook posts → private message ----
    for (const change of entry.changes || []) {
      const v = change.value || {};
      if (!config.replyToComments || change.field !== 'feed' || v.item !== 'comment' || v.verb !== 'add') continue;
      if (v.from?.id === entry.id) continue; // the page's own comment
      if (v.parent_id && v.parent_id !== v.post_id) continue; // only top-level comments
      if (store.alreadySeen(`comment_${v.comment_id}`)) continue;
      if (config.commentKeywords.length && !config.commentKeywords.some((k) => (v.message || '').toLowerCase().includes(k.toLowerCase()))) continue;

      const r = await meta.privateReplyToComment(v.comment_id, commentReplyText());
      if (r?.recipient_id) {
        store.updateUser(r.recipient_id, { platform: 'messenger', state: config.products.length === 1 ? 'AWAITING_EMAIL' : 'CHOOSING', productId: config.products.length === 1 ? config.products[0].id : undefined });
      }
      if (config.messages.commentPublicReply) await meta.publicReplyToComment(v.comment_id, config.messages.commentPublicReply);
    }
  }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Chatbot listening on port ${PORT}`));
