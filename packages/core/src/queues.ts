export const productQueueNames = {
  webhooksInbound: 'webhooks-inbound',
  messagesOutbound: 'messages-outbound',
  tokensRefresh: 'tokens-refresh',
  notifications: 'notifications',
  emailOutbound: 'email-outbound',
  smsOutbound: 'sms-outbound',
  campaignDispatch: 'campaign-dispatch',
  notificationScan: 'notification-scan',
} as const;

export type ProductQueueName = (typeof productQueueNames)[keyof typeof productQueueNames];
