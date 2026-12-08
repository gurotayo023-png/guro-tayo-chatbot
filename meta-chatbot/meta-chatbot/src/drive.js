// Google Drive: give a client "viewer" access to a file/folder and return its link.
const { google } = require('googleapis');

let driveClient = null;

function getDrive() {
  if (driveClient) return driveClient;
  const opts = { scopes: ['https://www.googleapis.com/auth/drive'] };
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    opts.credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    opts.keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  } else {
    throw new Error('Google credentials missing: set GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS');
  }
  driveClient = google.drive({ version: 'v3', auth: new google.auth.GoogleAuth(opts) });
  return driveClient;
}

/**
 * Share a file with an email as reader.
 * @returns {Promise<{ok:true, link:string, fileName:string} | {ok:false, reason:'not_google'|'error', error?:string}>}
 */
async function shareFile(fileId, email, productName) {
  const drive = getDrive();
  try {
    await drive.permissions.create({
      fileId,
      supportsAllDrives: true,
      sendNotificationEmail: true,
      emailMessage: `Thank you for purchasing ${productName}! You now have access to this file.`,
      requestBody: { type: 'user', role: 'reader', emailAddress: email },
    });
    const { data } = await drive.files.get({
      fileId,
      supportsAllDrives: true,
      fields: 'name,webViewLink',
    });
    return { ok: true, link: data.webViewLink, fileName: data.name };
  } catch (err) {
    const msg = (err?.errors?.[0]?.message || err.message || '').toLowerCase();
    const reason = err?.errors?.[0]?.reason || '';
    // Drive refuses to share with emails that have no Google account
    if (reason === 'invalidSharingRequest' || msg.includes('no google account') || msg.includes('invalid email')) {
      return { ok: false, reason: 'not_google', error: msg };
    }
    return { ok: false, reason: 'error', error: err.message };
  }
}

module.exports = { shareFile };
