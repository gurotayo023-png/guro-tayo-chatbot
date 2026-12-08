// =====================================================================
//  EDIT THIS FILE — your products, prices, payment details and replies
// =====================================================================

module.exports = {
  businessName: 'Guro Tayo',

  // ---------------------------------------------------------------
  // PRODUCTS
  // If you sell only ONE file, keep one product. With 2+ products the
  // bot lists them and asks the client to pick (by number or keyword).
  // driveFileId = the ID in the Google Drive link:
  //   https://drive.google.com/file/d/THIS_PART_IS_THE_ID/view
  //   https://drive.google.com/drive/folders/THIS_PART_IS_THE_ID
  // A folder works too — the client gets access to everything inside.
  // ---------------------------------------------------------------
  products: [
    {
      id: 'lac',
      name: 'LAC SESSION (All About LAC)',
      price: '₱199',
      description: 'All About LAC files, ready to use.',
      keywords: ['lac', 'lac session', 'all about lac'],
      driveFileId: '1LlbyQhwEKM_qDFxFnFzTf64as-1X0k1w', // folder: LAC PMES SERIES > ALL ABOUT LAC
    },
    {
      // Not shown in the numbered list. Given when the client asks for
      // LAC for MT / Master Teacher, or the 10 LAC topics.
      id: 'lac-mt',
      hidden: true,
      name: 'LAC for MT (10 Topics)',
      price: '₱199',
      description: '10 LAC session topics for Master Teachers (LAC 01–10) + All About LAC.',
      keywords: ['lac for mt', 'lac mt', 'mt lac', 'lac pmes', 'lac series'],
      // also chosen when the message mentions LAC + MT/master teacher, or "10 topics"
      matchWhen: (t) =>
        (/\blac\b/i.test(t) && /\b(mt|master|pmes series)\b/i.test(t)) ||
        /\b10\s*(lac\s*)?(topics?|sessions?)\b/i.test(t) ||
        /\bsampung\s+topic/i.test(t),
      driveFileId: '1p00m6FO2xRsJibqMncFW6_XOuv7gs9E5', // folder: LAC PMES SERIES (whole folder)
    },
    {
      id: 'pmes-mt',
      name: 'PMES (Master Teacher)',
      price: '₱199',
      description: 'Complete PMES files for Master Teachers.',
      keywords: ['master teacher', 'master'],
      driveFileId: '1kuZW1QK2YpFZjj4y7IMjR5OS2-s8j6-v', // folder: PMES > MASTER TEACHER FILES
    },
    {
      id: 'pmes-t17',
      name: 'PMES (Teacher 1–7)',
      price: '₱199',
      description: 'Complete PMES files for Teacher I to Teacher VII.',
      keywords: ['teacher 1', 'teacher i', 't1', 'teacher 1-7'],
      driveFileId: '1_NVByte2xv8TqQTzsibOGmNf1dKnK1P7', // folder: PMES > TEACHER 1-7
    },
    {
      id: 'all-about-aral',
      name: 'ALL ABOUT ARAL',
      price: '₱99',
      description: 'All About ARAL files in one folder.',
      keywords: ['all about aral'],
      driveFileId: '1QiDO94lTHFDarcByBsQj8_NfODdH1qJr', // folder: ALL ABOUT ARAL
    },
    {
      id: 'aral-ppt',
      name: 'ARAL PowerPoint, DLL & Worksheet (per grade)',
      price: '₱99 per grade',
      description: 'ARAL Math interactive PowerPoints, DLL and worksheets for your chosen grade.',
      keywords: ['powerpoint', 'ppt', 'worksheet', 'dll', 'per grade', 'aral ppt', 'aral powerpoint'],
      // Each grade is sold separately — the bot asks which grade
      variants: [
        { id: 'g1', label: 'Grade 1', number: 1, driveFileId: '1pBiWgtg_f8sYGWVdLkGCkWKHIJZmuIut' },
        { id: 'g2', label: 'Grade 2', number: 2, driveFileId: '1j3PV-3RrjbMz3kMz2mnvZ8WjYPjH6-3d' },
        { id: 'g3', label: 'Grade 3', number: 3, driveFileId: '1UI9Nppyxo-YS75C4GAqq5evxhYiTDZTM' },
        { id: 'g4', label: 'Grade 4', number: 4, driveFileId: '1CV9xKJBW8EnzT-_1ZHDZ0C2A_RCMOfDb' },
        { id: 'g5', label: 'Grade 5', number: 5, driveFileId: '1Oc5NdcVSVH9s7jMOQcRyFdftqeP0HNVi' },
        { id: 'g6', label: 'Grade 6', number: 6, driveFileId: '1hdBojepNLIWafErpH4Qg0ybnwnimjHG7' },
        { id: 'g7', label: 'Grade 7', number: 7, driveFileId: '1t7LXQVe1XiphklqDcJlO3GqXod7NcjvL' },
        { id: 'g8', label: 'Grade 8', number: 8, driveFileId: '1VjgDaSnps4F9fEXaaz4-V1CpH6B4Oxzc' },
        { id: 'g9', label: 'Grade 9', number: 9, driveFileId: '1w5OZNirVlqMg8CZiqrSS0nwRArLqRh-h' },
        { id: 'g10', label: 'Grade 10', number: 10, driveFileId: '1mmvitcB5C7wotPCmFrvE4gHRyBf3kMJ7' },
      ],
    },
    {
      id: 'item-analysis',
      name: 'ITEM ANALYSIS (6th Batch)',
      price: '₱99',
      description: 'Item Analysis templates — 6th batch.',
      keywords: ['item analysis', '6th batch', 'item'],
      driveFileId: '1WQgTBjYBSFH9PI_R-Juo_oz4yI0s_sj7', // folder: 6TH BATCH- ITEM ANALYSIS
    },
  ],

  // ---------------------------------------------------------------
  // PAYMENT DETAILS (sent after the client asks the price / shows interest)
  // ---------------------------------------------------------------
  paymentDetails: [
    '💳 PAYMENT OPTIONS',
    'GCash / Maya: 09774762550',
    'Account name: MADEL BROSULA',
    '(shows as Ma**l B. in the app)',
  ].join('\n'),

  // true  = client must send a payment screenshot BEFORE the email is accepted
  // false = follows your flow exactly: payment details -> email -> access
  requirePaymentProof: false,

  // ---------------------------------------------------------------
  // FAQ — answered automatically when a message contains a keyword
  // ---------------------------------------------------------------
  faq: [
    {
      keywords: ['legit', 'scam', 'totoo', 'real'],
      answer: '100% legit po! 😊 You get instant Google Drive access right after you send your email.',
    },
    {
      keywords: ['how to get', 'paano makuha', 'paano ma-access', 'how do i get', 'delivery', 'send the file'],
      answer: 'After payment, just send your Gmail address here and the bot will give you Google Drive access automatically. 📂',
    },
    {
      keywords: ['lifetime', 'expire', 'forever'],
      answer: 'Yes po, lifetime access! The file stays in your Google Drive "Shared with me".',
    },
    {
      keywords: ['paid', 'bayad na', 'nagbayad', 'done paying', 'sent payment', 'sent na'],
      answer: 'Thank you po! 🙏 Please send your GMAIL address here so we can give you access to the file.',
    },
    {
      keywords: ['refund'],
      answer: 'Since this is a digital file, we don\'t offer refunds, but message us if you have any problem and we\'ll help. 🙏',
    },
  ],

  // ---------------------------------------------------------------
  // BOT MESSAGES — {name}, {price}, {description}, {link}, {email}
  // are filled in automatically
  // ---------------------------------------------------------------
  messages: {
    offer:
      'Hi! 👋 Thanks for your interest in {name}.\n\n' +
      '💰 Price: {price}\n' +
      '📦 {description}',

    chooseProduct: 'Hi po! 👋 Here are our available files:\n\n{list}\n\nReply with the NUMBER of the file you want. 😊',

    chooseVariant: '{name} — {price}\n\nWhich grade po? Available: {list}\n\nReply with the grade number (example: 4).',

    buyMore: 'Need another file or grade? Just type its number or name anytime. 😊',

    afterPayment:
      '✅ After paying, reply here with your GMAIL address (example: juan@gmail.com) and you will get instant access to the file.',

    afterPaymentWithProof:
      '✅ After paying, please send a SCREENSHOT of your payment here, then your GMAIL address.',

    proofReceived: 'Payment screenshot received, thank you! 🙏 Now send your GMAIL address to get access.',

    needProofFirst: 'Thank you! Please send your payment screenshot first, then we\'ll give access to {email}. 🙏',

    sharing: '⏳ Giving access to {email}...',

    delivered:
      '🎉 Done! {email} now has access to {name}.\n\n' +
      '📂 Open your file here:\n{link}\n\n' +
      'Make sure you are logged in to Google with {email}. Thank you for your purchase! 💙',

    alreadyDelivered: 'You already have access po! 📂 Here is your link again:\n{link}',

    notGoogleEmail:
      'Sorry, that email can\'t receive Google Drive access. 😅 Please send a GMAIL address (or a Google account email).',

    shareError: 'Sorry, something went wrong while giving access. 😥 Our team will check and send it manually shortly.',

    humanHandoff: 'Okay po, a team member will reply to you shortly. 🙏',

    fallback:
      'Sorry, I didn\'t quite get that. 😊\n' +
      '• Type PRICE to see the price and payment details\n' +
      '• Send your GMAIL after paying to get the file\n' +
      '• Type AGENT to talk to a person',

    // Public reply posted under a comment after the bot DMs the commenter
    commentPublicReply: 'Sent you a message po! 📩',
  },

  // Words that trigger the offer / price
  priceKeywords: [
    'price', 'how much', 'hm', 'hmm', 'magkano', 'presyo', 'pm', 'pm sent', 'interested',
    'avail', 'order', 'buy', 'bili', 'mine', 'payment', 'pay', 'bayad', 'gcash', 'maya', 'details', 'info',
  ],

  // Words that hand the conversation to a human (bot pauses for this client)
  humanKeywords: ['agent', 'human', 'person', 'tao', 'admin', 'representative'],

  // Hours the bot stays quiet for a client after a human takes over
  humanPauseHours: 12,

  // Reply to Facebook post comments with a private message? (needs "feed" webhook)
  replyToComments: true,
  // Only DM commenters whose comment contains one of these words (empty = every comment)
  commentKeywords: [],
};
