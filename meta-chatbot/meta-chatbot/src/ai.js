// OPTIONAL: answers free-form questions with Claude when ANTHROPIC_API_KEY is set.
// Without a key the bot uses the FAQ + fallback message only.
const config = require('../config');

function systemPrompt() {
  const products = config.products
    .map((p) => `- ${p.name}: ${p.price}. ${p.description}`)
    .join('\n');
  const faq = config.faq.map((f) => `- ${f.answer}`).join('\n');
  return [
    `You are the friendly Messenger assistant of ${config.businessName}, a shop selling digital files delivered via Google Drive.`,
    'Reply in the same language the customer uses (English, Tagalog or Taglish). Keep replies short (1-3 sentences), warm, with at most one emoji.',
    'Only answer questions about the products, price, payment and delivery. Never invent prices, discounts, or payment accounts.',
    'If you are unsure, or the question is unrelated, say a team member will reply and suggest typing AGENT.',
    'Always remind them: after paying, send their Gmail address here to get instant access.',
    '',
    'PRODUCTS:', products,
    '', 'PAYMENT DETAILS:', config.paymentDetails,
    '', 'FACTS:', faq,
  ].join('\n');
}

async function answer(question) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
        max_tokens: 300,
        system: systemPrompt(),
        messages: [{ role: 'user', content: question }],
      }),
    });
    if (!res.ok) {
      console.error('AI error', res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data.content?.map((c) => c.text || '').join('').trim() || null;
  } catch (err) {
    console.error('AI error', err.message);
    return null;
  }
}

module.exports = { answer };
