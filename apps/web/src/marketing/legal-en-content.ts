export const EN_PRIVACY_SECTIONS = [
  {
    title: 'Who we are',
    body:
      'Directora provides Instagram automation for business and creator accounts connected through Meta’s official Instagram Login. Contact: info@directora.ir.',
  },
  {
    title: 'Instagram account data',
    body:
      'When you connect a professional Instagram account we receive from the Instagram Graph API: user_id, username, display name, profile picture URL, account type, and follower count. We store an encrypted long-lived access token (AES-256-GCM) and its expiry. We never ask for or store your Instagram password.',
  },
  {
    title: 'Media preview cache',
    body:
      'To let you choose posts in automations we briefly cache up to 12 recent media items (id, type, caption up to 80 characters, permalink, thumbnail URL, timestamp) in Redis for a short period.',
  },
  {
    title: 'Messages and automation',
    body:
      'When someone comments or sends a direct message, Meta delivers webhook events. Each event is stored in webhook_events with the full parsed payload: sender IGSID, event type, comment or message id when present, media id when present, the full comment or direct message text, and the event timestamp. Automation logs keep IGSID, the matched rule keyword (if any), action type, and send status. We may create or update workspace contacts with instagramIgsid when your automations need them.',
  },
  {
    title: 'Your Directora account',
    body:
      'We store email, optional verified mobile number, display name, workspace membership, automation rules you configure, and operational logs needed to run the product. Data is separated per workspace (tenant).',
  },
  {
    title: 'Why we use data',
    body:
      'Data is used only to provide automation and messaging features for the business that connected its Instagram account. We do not sell personal data.',
  },
  {
    title: 'Disconnect and deletion',
    body:
      'You can disconnect from the Directora panel. That removes the encrypted token, marks the Instagram connection REVOKED, pauses ACTIVE automation rules for that account, and sets webhookSubscribed to false. We do not call a Meta unsubscribe API for Instagram Login (not documented). Meta may still POST webhooks; those events can still be stored, but processing stops with status IGNORED when no ACTIVE account matches. Clearing webhook payloadJson and redacting automation log fields happens only when Meta calls /api/instagram/deauthorize or /api/instagram/data-deletion. A minimal DataDeletionRequest record (confirmation code and igUserId, no token) may remain. Stored page profile fields and workspace contacts are not deleted on panel disconnect alone. See /data-deletion and /en/data-deletion.',
  },
  {
    title: 'Retention',
    body:
      'We keep data while your account is connected and the service is in use. After disconnect or a confirmed deletion request, Instagram access tokens are removed. A minimal record of a data-deletion request (without tokens) may remain to prove the request was handled. We do not state fixed day counts where the product has no hard-coded expiry for every data type.',
  },
] as const;

export const EN_DATA_DELETION_SECTIONS = [
  {
    title: 'Disconnect in Directora',
    body:
      'Workspace admins can disconnect an Instagram account from the Directora panel. This deletes the encrypted access token, sets status to REVOKED, pauses ACTIVE automation rules for that account, and sets webhookSubscribed to false. There is no documented Meta unsubscribe call from our side. Events Meta sends afterward may still be saved in webhook_events but are not executed (IGNORED) because the account is no longer ACTIVE.',
  },
  {
    title: 'Meta callbacks',
    body:
      'Meta may send a deauthorize notification to /api/instagram/deauthorize or a user data deletion request to /api/instagram/data-deletion. We process these callbacks, revoke the Instagram connection, and record the deletion request.',
  },
  {
    title: 'What is removed',
    body:
      'Panel disconnect: encrypted token removed; automations paused; webhookSubscribed false. Webhook payloads and automation logs are not bulk-cleared on disconnect alone; stored page profile and contacts stay. Meta deauthorize or data-deletion callbacks: same token removal and rule pausing, plus webhook payloadJson cleared for that account’s events and automation log IGSID/keyword fields redacted. A minimal DataDeletionRequest row (confirmation code and igUserId, no token) may remain.',
  },
  {
    title: 'Need help?',
    body: 'Email info@directora.ir if you cannot access the panel.',
  },
] as const;