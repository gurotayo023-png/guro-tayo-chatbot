// Meta Graph API helpers (Messenger + Instagram messaging use the same Send API).
const GRAPH = `https://graph.facebook.com/${process.env.GRAPH_VERSION || 'v23.0'}`;
const token = () => process.env.PAGE_ACCESS_TOKEN;

async function graphPost(path, body) {
  const res = await fetch(`${GRAPH}${path}?access_token=${encodeURIComponent(token())}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) console.error(`[send] Graph API ${path} FAILED:`, JSON.stringify(data));
  else if (path === '/me/messages' && !body.sender_action) console.log('[send] delivered to Messenger');
  return data;
}

// Messenger limit is 2000 chars per message
function chunks(text, size = 1900) {
  const out = [];
  let rest = String(text);
  while (rest.length > size) {
    let cut = rest.lastIndexOf('\n', size);
    if (cut < size / 2) cut = size;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut).trimStart();
  }
  if (rest) out.push(rest);
  return out;
}

async function sendText(recipientId, text) {
  for (const part of chunks(text)) {
    await graphPost('/me/messages', {
      recipient: { id: recipientId },
      messaging_type: 'RESPONSE',
      message: { text: part },
    });
  }
}

async function typing(recipientId) {
  return graphPost('/me/messages', { recipient: { id: recipientId }, sender_action: 'typing_on' });
}

// Private reply to a Facebook post comment (opens a DM with the commenter)
async function privateReplyToComment(commentId, text) {
  return graphPost('/me/messages', { recipient: { comment_id: commentId }, message: { text: chunks(text)[0] } });
}

// Public reply under the comment
async function publicReplyToComment(commentId, text) {
  return graphPost(`/${commentId}/comments`, { message: text });
}

module.exports = { sendText, typing, privateReplyToComment, publicReplyToComment };
