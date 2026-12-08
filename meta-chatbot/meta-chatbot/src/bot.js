// Conversation logic. Platform-independent: takes an incoming message,
// returns the replies to send. Dependencies are injected so it can be tested.
const config = require('../config');

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const GRADE_RE = /\b(?:grade|gr\.?|g)\s*-?\s*(\d{1,2})\b/i;

const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
const norm = (s) => ` ${String(s || '').toLowerCase().replace(/[^\p{L}\p{N}@.\s-]/gu, ' ').replace(/\s+/g, ' ')} `;
const hasAny = (text, words) => words.some((w) => norm(text).includes(` ${w.toLowerCase()} `));
const startsWord = (text, words) => words.some((w) => norm(text).includes(` ${w.toLowerCase()}`));

const getProduct = (id) => config.products.find((p) => p.id === id) || null;
const getVariant = (p, id) => (p?.variants || []).find((v) => v.id === id) || null;
const fullName = (p, v) => (v ? `${p.name} — ${v.label}` : p.name);

function paymentBlock() {
  const after = config.requirePaymentProof ? config.messages.afterPaymentWithProof : config.messages.afterPayment;
  return `${config.paymentDetails}\n\n${after}`;
}

// Full offer: info + price + payment details + next step
function offerText(p, v) {
  return `${fill(config.messages.offer, { name: fullName(p, v), price: p.price, description: p.description })}\n\n${paymentBlock()}`;
}

const visibleProducts = () => config.products.filter((p) => !p.hidden);

function productListText() {
  const list = visibleProducts().map((p, i) => `${i + 1}️⃣ ${p.name} — ${p.price}`).join('\n');
  return fill(config.messages.chooseProduct, { list });
}

function variantListText(p) {
  const list = p.variants.map((v) => v.label).join(', ');
  return fill(config.messages.chooseVariant, { name: p.name, price: p.price, list });
}

// Which variant (e.g. grade) does the text mention?
function findVariant(p, text, allowBareNumber) {
  if (!p?.variants) return null;
  const g = text.match(GRADE_RE);
  let num = g ? parseInt(g[1], 10) : null;
  if (num === null && allowBareNumber) {
    const t = norm(text).trim();
    if (/^\d{1,2}$/.test(t)) num = parseInt(t, 10);
  }
  if (num !== null) return p.variants.find((v) => v.number === num) || null;
  return p.variants.find((v) => (v.keywords || []).length && startsWord(text, v.keywords)) || null;
}

// Which product does the text mention? (number from the list, or keyword)
function findProduct(text, allowBareNumber) {
  const t = norm(text).trim();
  if (allowBareNumber && /^\d{1,2}$/.test(t)) return visibleProducts()[parseInt(t, 10) - 1] || null;
  // special rules first (e.g. "LAC for MT" must not become plain LAC or PMES MT)
  const byRule = config.products.find((p) => typeof p.matchWhen === 'function' && p.matchWhen(text));
  if (byRule) return byRule;
  const byKeyword = config.products.find((p) => startsWord(text, p.keywords));
  if (byKeyword) return byKeyword;
  // "grade 5" alone → the product that has grade variants
  if (GRADE_RE.test(text)) return config.products.find((p) => p.variants) || null;
  return null;
}

function matchFaq(text) {
  return config.faq.find((f) => startsWord(text, f.keywords));
}

/** Message text to send as a private reply to a post comment (one message only). */
function commentReplyText() {
  const p = config.products[0];
  return config.products.length === 1 && !p.variants ? offerText(p) : productListText();
}

function createBot({ store, drive, ai, notifyAdmin = async () => {} }) {
  /**
   * @param {{userId:string, platform:string, text?:string, hasImage?:boolean}} msg
   * @returns {Promise<string[]>} replies
   */
  async function handle(msg) {
    const { userId, platform } = msg;
    const text = (msg.text || '').trim();
    let user = store.getUser(userId);

    // Bot paused because a human took over this conversation
    if (user.pausedUntil && Date.now() < user.pausedUntil) return [];

    // 1) Talk to a human
    if (text && hasAny(text, config.humanKeywords)) {
      store.updateUser(userId, { pausedUntil: Date.now() + config.humanPauseHours * 3600e3 });
      await notifyAdmin(`🙋 A client (${platform} ${userId}) asked for a human. Bot paused ${config.humanPauseHours}h for them.`);
      return [config.messages.humanHandoff];
    }

    // 2) Payment screenshot
    if (msg.hasImage && !text && user.state !== 'NEW') {
      user = store.updateUser(userId, { proofReceived: true });
      await notifyAdmin(`🧾 Payment screenshot received from ${platform} ${userId}.`);
      if (user.pendingEmail && readyToDeliver(user)) return deliver(user, user.pendingEmail);
      return [config.messages.proofReceived];
    }

    // 3) Product / variant selection
    const selection = text ? select(user, text) : null;
    if (selection) user = selection.user;

    let product = getProduct(user.productId) || (config.products.length === 1 ? config.products[0] : null);
    const variant = getVariant(product, user.variantId);

    // 4) Email → share Drive → send link
    const emailMatch = text.match(EMAIL_RE);
    if (emailMatch) {
      const email = emailMatch[0].toLowerCase();
      if (!product) {
        store.updateUser(userId, { pendingEmail: email, state: 'CHOOSING' });
        return [productListText()];
      }
      if (product.variants && !variant) {
        store.updateUser(userId, { pendingEmail: email, productId: product.id, state: 'CHOOSING_VARIANT' });
        return [variantListText(product)];
      }
      if (config.requirePaymentProof && !user.proofReceived) {
        store.updateUser(userId, { pendingEmail: email, productId: product.id, state: 'AWAITING_PROOF' });
        return [fill(config.messages.needProofFirst, { email })];
      }
      return deliver(store.updateUser(userId, { productId: product.id }), email);
    }

    // 5) A selection was just made
    // (an email sent before choosing is not delivered yet — the client
    //  must first see the price & payment details, then send the email again)
    if (selection) {
      if (user.pendingEmail) store.updateUser(userId, { pendingEmail: null });
      return [selection.reply];
    }

    // 6) FAQ
    const faq = text && matchFaq(text);
    if (faq) {
      const out = [faq.answer];
      if (user.state === 'NEW') out.push(...offerFor(userId));
      return out;
    }

    // 7) Price / interest / first message after seeing the post
    if (user.state === 'NEW' || hasAny(text, config.priceKeywords) || (msg.hasImage && !text)) {
      return offerFor(userId);
    }

    // 8) Anything else → AI (if configured) or fallback
    const aiReply = text ? await ai.answer(text) : null;
    return [aiReply || config.messages.fallback];
  }

  // Detects a product / variant choice in the text and updates state.
  function select(user, text) {
    const id = user.id;
    const current = getProduct(user.productId);

    // Waiting for a grade
    if (user.state === 'CHOOSING_VARIANT' && current?.variants) {
      const v = findVariant(current, text, true);
      if (v) {
        const u = store.updateUser(id, { variantId: v.id, state: nextState(user) });
        return { user: u, reply: offerText(current, v) };
      }
    }

    const p = findProduct(text, user.state !== 'CHOOSING_VARIANT');
    if (!p) {
      // a grade mentioned for the product already chosen
      const v = current && findVariant(current, text, false);
      if (v) {
        const u = store.updateUser(id, { variantId: v.id, state: nextState(user) });
        return { user: u, reply: offerText(current, v) };
      }
      return null;
    }

    if (p.variants) {
      const v = findVariant(p, text, false);
      if (v) {
        const u = store.updateUser(id, { productId: p.id, variantId: v.id, state: nextState(user) });
        return { user: u, reply: offerText(p, v) };
      }
      const u = store.updateUser(id, { productId: p.id, variantId: null, state: 'CHOOSING_VARIANT' });
      return { user: u, reply: variantListText(p) };
    }

    const u = store.updateUser(id, { productId: p.id, variantId: null, state: nextState(user) });
    return { user: u, reply: offerText(p) };
  }

  function nextState(user) {
    return config.requirePaymentProof && !user.proofReceived ? 'AWAITING_PROOF' : 'AWAITING_EMAIL';
  }

  function readyToDeliver(user) {
    const p = getProduct(user.productId);
    return p && (!p.variants || getVariant(p, user.variantId));
  }

  function offerFor(userId) {
    const user = store.getUser(userId);
    const p = getProduct(user.productId) || (config.products.length === 1 ? config.products[0] : null);
    if (!p) {
      store.updateUser(userId, { state: 'CHOOSING' });
      return [productListText()];
    }
    if (p.variants && !getVariant(p, user.variantId)) {
      store.updateUser(userId, { productId: p.id, state: 'CHOOSING_VARIANT' });
      return [variantListText(p)];
    }
    store.updateUser(userId, { productId: p.id, state: nextState(user) });
    return [offerText(p, getVariant(p, user.variantId))];
  }

  async function deliver(user, email) {
    const product = getProduct(user.productId) || config.products[0];
    const variant = getVariant(product, user.variantId);
    const key = variant ? `${product.id}:${variant.id}` : product.id;
    const name = fullName(product, variant);
    const vars = { name, price: product.price, email };

    const prev = user.delivered?.[key];
    if (prev && prev.email === email) {
      return [fill(config.messages.alreadyDelivered, { ...vars, link: prev.link })];
    }

    const fileId = variant ? variant.driveFileId : product.driveFileId;
    const result = await drive.shareFile(fileId, email, name);

    if (result.ok) {
      store.updateUser(user.id, {
        state: 'DONE',
        pendingEmail: null,
        proofReceived: false, // next purchase needs a new screenshot
        email,
        delivered: { ...(user.delivered || {}), [key]: { email, link: result.link, at: new Date().toISOString() } },
      });
      store.logSale({ userId: user.id, platform: user.platform, product: name, email, link: result.link });
      await notifyAdmin(`✅ Sold: ${name} (${product.price}) → ${email}`);
      return [fill(config.messages.delivered, { ...vars, link: result.link }), config.messages.buyMore];
    }

    if (result.reason === 'not_google') {
      store.updateUser(user.id, { pendingEmail: null });
      return [config.messages.notGoogleEmail];
    }

    console.error('Drive share failed:', result.error);
    store.updateUser(user.id, { state: 'NEEDS_MANUAL', pendingEmail: email });
    await notifyAdmin(`⚠️ Could not share ${name} with ${email} (user ${user.id}): ${result.error}`);
    return [config.messages.shareError];
  }

  return { handle };
}

module.exports = { createBot, commentReplyText, EMAIL_RE };
