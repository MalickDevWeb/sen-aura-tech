export interface NotificationsConfig {
  notifyAdminOnQuote: boolean;
  notifyAdminOnQuoteRequest?: boolean;
  notifyAdminOnOrder: boolean;
  notifyAdminOnOrderPaid?: boolean;
  notifyAdminOnPaymentFailed?: boolean;
  notifyAdminOnPayoutRequest?: boolean;
  notifyAdminOnAmbassador: boolean;
  notifyAdminOnAmbassadorProspect?: boolean;
  notifyAdminOnAcademyEnrollment?: boolean;
  notifyAdminOnCertificate?: boolean;
  notifyAdminOnAccountCreated?: boolean;
  notifyAdminOnCv: boolean;
  notifyAdminOnPartner?: boolean;
  notifyAdminOnSupport?: boolean;
  notifyAdminOnMission?: boolean;
  notifyAdminOnDelegation?: boolean;
  notifyClientByEmail?: boolean;
  adminNotificationEmail: string;
  extraNotificationEmails?: string;
  routingEmailCommercial?: string;
  routingEmailAcademy?: string;
  routingEmailSupport?: string;
  routingEmailPartners?: string;
  sendCustomerSmsConfirmation: boolean;
  sendCustomerEmailInvoice: boolean;
  highValueAlertThresholdFCFA: number;
}
