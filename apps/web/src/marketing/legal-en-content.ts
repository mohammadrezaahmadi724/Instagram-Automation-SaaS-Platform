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
      'When someone comments or sends a direct message, Meta delivers webhook events. We process message text, sender IGSID, and related event metadata to run your automation rules. We store automation logs (including matched keyword summaries and delivery status) and may create workspace contact records linked to an Instagram IGSID when your rules need them.',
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
      'You can disconnect from the Directora panel. Meta may also call our deauthorize callback at /api/instagram/deauthorize or the data deletion callback at /api/instagram/data-deletion. Instructions are at /data-deletion and /en/data-deletion. When you disconnect, encrypted tokens are removed, automation rules for that account are paused, and related webhook payloads in our system are cleared per our deletion routines.',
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
      'Workspace admins can disconnect an Instagram account from the Directora panel. This removes the encrypted access token, marks the connection as revoked, pauses active automations for that account, and sets webhook delivery for that account to inactive on our side.',
  },
  {
    title: 'Meta callbacks',
    body:
      'Meta may send a deauthorize notification to /api/instagram/deauthorize or a user data deletion request to /api/instagram/data-deletion. We process these callbacks, revoke the Instagram connection, and record the deletion request.',
  },
  {
    title: 'What is removed',
    body:
      'After disconnect or deletion processing, encrypted tokens are deleted, automations stop, and related stored webhook payload content for that account is cleared. A minimal deletion-request record without tokens may remain for compliance.',
  },
  {
    title: 'Need help?',
    body: 'Email info@directora.ir if you cannot access the panel.',
  },
] as const;