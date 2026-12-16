export interface NotificationsConfig {
  notifyAdminOnQuote: boolean;
  notifyAdminOnOrder: boolean;
  notifyAdminOnAmbassador: boolean;
  notifyAdminOnCv: boolean;
  notifyAdminOnPartner?: boolean;
  notifyAdminOnSupport?: boolean;
  notifyAdminOnMission?: boolean;
  notifyAdminOnDelegation?: boolean;
  notifyClientByEmail?: boolean;
  adminNotificationEmail: string;
  extraNotificationEmails?: string;
  sendCustomerSmsConfirmation: boolean;
  sendCustomerEmailInvoice: boolean;
  highValueAlertThresholdFCFA: number;
}
