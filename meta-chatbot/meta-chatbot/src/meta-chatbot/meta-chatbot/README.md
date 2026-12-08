# Meta Chatbot → Google Drive Auto-Delivery

A Facebook Messenger + Instagram DM bot that sells your digital file automatically.

## The flow

```
You post on your Page
   │
Client comments / messages ("hm", "price", "interested", or any question)
   │
Bot replies: product + price + PAYMENT DETAILS
   │        (FAQ questions answered automatically; random questions → AI or a help menu)
Client pays and sends their Gmail
   │
Bot gives that Gmail "viewer" access to your Google Drive file/folder
   │
Bot sends the Google Drive link back to the client ✅
```

Extras that are already included:
- **Comment to DM:** when someone comments on your Facebook post, the bot sends them a private message with the price and payment details and posts "Sent you a message po! 📩" under their comment.
- **Non-Gmail emails:** if the address has no Google account (Yahoo, for example), the bot asks for a Gmail.
- **Repeat buyers:** if a client sends the same email again, the bot just resends the link.
- **Talk to a person:** if the client types AGENT, the bot stops replying to them for 12 hours. It also stops by itself when you reply manually from your inbox.
- **Payment screenshot (optional):** set `requirePaymentProof: true` and the bot asks for a screenshot before it gives access.
- **Sales log:** every delivery is saved to `data/sales.csv` (date, platform, client, product, email, link).
- **Multiple products:** add more items in `config.js` and the bot asks the client to choose.
- **Optional AI answers** to off-script questions (add an Anthropic API key).

---

## STEP 1 — Edit `config.js`

Open `config.js` and change:
- `products` → name, price, description, and the **Google Drive file ID**
- `paymentDetails` → your GCash, Maya and bank details
- `faq` and `messages` → wording (Taglish is fine)

Test the conversation on your computer (needs Node.js 18+ from nodejs.org):
```
npm install
npm test
```

## STEP 2 — Google Drive access (service account)

1. Go to https://console.cloud.google.com and create a project.
2. Go to **APIs & Services → Library** and enable the **Google Drive API**.
3. Go to **APIs & Services → Credentials → Create credentials → Service account** and create one (no roles needed).
4. Open the service account, then go to **Keys → Add key → JSON**. A `.json` file downloads. Keep it private.
5. Copy the service account email (it looks like `bot@your-project.iam.gserviceaccount.com`).
6. In Google Drive, right-click your product file/folder, choose **Share**, add that email as **Editor**, and click Send.
7. Under the file's Share settings ⚙️, make sure **"Editors can change permissions and share"** is ON.
8. Put the file ID in `config.js` (it's the long code in the link after `/d/` or `/folders/`).

## STEP 3 — Put the bot online (free/cheap hosting)

The bot needs a public HTTPS address. The easiest option is **Render.com**:
1. Upload this folder to a GitHub repository. Don't upload `.env` or the JSON key; `.gitignore` already leaves them out.
2. On Render, choose **New → Web Service**, then select the repo.
   - Build command: `npm install`
   - Start command: `npm start`
3. Under **Environment**, add the variables from `.env.example`:
   - `VERIFY_TOKEN`: any word you make up
   - `GOOGLE_SERVICE_ACCOUNT_JSON`: paste the whole content of the JSON key
   - `PAGE_ACCESS_TOKEN`, `APP_SECRET`, `META_APP_ID`: you get these in Step 4
4. Deploy, then copy your URL, e.g. `https://my-bot.onrender.com`.

> ⚠️ On Render's free plan the bot "sleeps" after 15 minutes of no traffic, so the first reply can be slow and saved data can reset.
> For real selling, use a paid plan (about $7/month) **with a Persistent Disk** mounted and `DATA_DIR` pointing to it. Railway or a small VPS also work.

## STEP 4 — Connect to your Facebook Page / Instagram

1. Go to https://developers.facebook.com and choose **My Apps → Create App → Business** type.
2. Add the **Messenger** product.
3. Under **Messenger → Settings → Access Tokens**, connect your Page and click **Generate token**. Put it in `PAGE_ACCESS_TOKEN`.
4. Under **App settings → Basic**, copy the **App ID** to `META_APP_ID` and the **App Secret** to `APP_SECRET`.
5. Under **Messenger → Settings → Webhooks**:
   - Callback URL: `https://my-bot.onrender.com/webhook`
   - Verify token: the same word as `VERIFY_TOKEN`
   - Subscribe your Page to these fields: `messages`, `messaging_postbacks`, `message_echoes`, `feed` (feed is for comment replies)
6. **Instagram (optional):** link your IG Professional account to the Page, turn on **Allow access to messages** in the Instagram app (Settings → Messages), add the Instagram webhook in the app and subscribe to `messages`.
7. **Go live:** while the app is in Development mode, the bot only replies to people with a role on the app (you and your testers). To reply to the public:
   - Submit **App Review** for `pages_messaging` (plus `pages_read_engagement` and `pages_manage_metadata` for comments, and `instagram_manage_messages` for IG)
   - Complete **Business Verification**
   - Switch the app to **Live**

## Getting sale notifications (optional)
Message your own Page from your personal account. Find your ID in your host's logs or in `data/store.json`, then set it as `ADMIN_PSID`. The bot will message you for every sale, payment screenshot, help request or error.

---

## Important notes
- **Payment is not automatically verified.** GCash and bank transfers can't be checked by a bot. With the default flow, anyone who sends an email gets access. Turn on `requirePaymentProof: true` if you want a screenshot first, and check `data/sales.csv` against your GCash history.
- Meta only allows the bot to reply within **24 hours** of the client's last message, which is fine for this flow.
- A comment can get only **one** private message, and the client has to reply before the conversation continues.
- If a share fails (wrong file ID, or the service account isn't an Editor), the bot tells the client the team will send it manually and alerts you.

## Files
| File | What it does |
|---|---|
| `config.js` | **Your settings**: products, prices, payment, replies |
| `src/server.js` | Receives messages and comments from Meta |
| `src/bot.js` | Conversation logic |
| `src/drive.js` | Shares the Google Drive file |
| `src/meta.js` | Sends messages through Meta |
| `src/ai.js` | Optional AI answers |
| `test/simulate.js` | Offline conversation test |
