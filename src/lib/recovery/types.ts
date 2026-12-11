export type RecoveryCycleId =
  | "cycle-01-first-exit"
  | "cycle-02-indecision"
  | "cycle-03-product-abandon"
  | "cycle-04-cart-abandon"
  | "cycle-05-cart-return"
  | "cycle-06-aov-upsell"
  | "cycle-07-last-chance"
  | "cycle-08-returning-day";

export type RecoveryTriggerType =
  | "exit_intent"
  | "indecision_40s"
  | "product_abandon"
  | "cart_abandon"
  | "cart_return"
  | "single_pack_cart"
  | "last_chance_return"
  | "returning_next_day";

export type RecoveryEventName =
  | "exit_intent_detected"
  | "offer_impression"
  | "offer_accepted"
  | "offer_rejected"
  | "discount_applied"
  | "checkout_redirected"
  | "checkout_started"
  | "purchase_completed";

export type RecoveryGroup = "treatment" | "control";

export interface RecoveryCampaign {
  id: RecoveryCycleId;
  cycleNumber: number;
  name: string;
  trigger: RecoveryTriggerType;
  enabled: boolean;
  discountPct: number;
  headline: string;
  subheadline: string;
  body: string;
  ctaLabel: string;
  dismissLabel: string;
  badgeText: string;
  ttlMinutes: number;
  maxPerVisitorPerDay: number;
  delaySeconds: number;
  minCartItems: number;
  maxCartItems: number | null;
  requiresProductView: boolean;
  requiresReturningCart: boolean;
  requiresNextDayReturn: boolean;
  isAovUpsell: boolean;
  priority: number;
}

export interface RecoverySettings {
  unitCostBrl: number;
  minMarginPct: number;
  maxDiscountPct: number;
  controlGroupPct: number;
  sessionMaxOffers: number;
  minCooldownSeconds: number;
  enableMobileTriggers: boolean;
}

export interface AovKitOption {
  id: string;
  name: string;
  subtitle: string;
  packs: number;
  totalGrams: number;
  items: { id: string; title: string; qty: number }[];
  regularTotalBrl: number;
  discountPct: number;
  finalTotalBrl: number;
  savingsBrl: number;
  marginPct: number;
  inStock: boolean;
  badge: string | null;
  image: string;
}

export interface IssuedPromoToken {
  id: string;
  code: string;
  token: string;
  campaignId: RecoveryCycleId;
  visitorId: string;
  discountPct: number;
  requestedDiscountPct: number;
  cappedByMargin: boolean;
  createdAt: number;
  expiresAt: number;
  used: boolean;
  usedAt: number | null;
  orderId: string | null;
  transactionId: string | null;
}

export interface RecoveryEventRecord {
  id: string;
  event: RecoveryEventName;
  visitorId: string;
  sessionId: string;
  group: RecoveryGroup;
  campaignId: RecoveryCycleId | null;
  tokenId: string | null;
  orderId: string | null;
  transactionId: string | null;
  cartValueBrl: number;
  discountBrl: number;
  itemCount: number;
  device: "mobile" | "desktop";
  path: string;
  createdAt: number;
}

export interface AttributedOrderRecord {
  orderId: string;
  transactionId: string;
  visitorId: string;
  group: RecoveryGroup;
  campaignId: RecoveryCycleId | null;
  tokenId: string | null;
  promoCode: string | null;
  method: "pix" | "card";
  status: "PENDING" | "PAID" | "CANCELLED" | "FAILED";
  grossBrl: number;
  discountBrl: number;
  shippingBrl: number;
  netBrl: number;
  itemCount: number;
  cogsBrl: number;
  createdAt: number;
  paidAt: number | null;
}

export interface AdminAuthRecord {
  passwordHash: string;
  salt: string;
  claimedAt: number;
}

export interface RecoveryStoreData {
  version: number;
  campaigns: RecoveryCampaign[];
  settings: RecoverySettings;
  tokens: IssuedPromoToken[];
  events: RecoveryEventRecord[];
  orders: AttributedOrderRecord[];
  adminAuth: AdminAuthRecord | null;
}

export interface CycleMetrics {
  campaignId: RecoveryCycleId;
  cycleNumber: number;
  name: string;
  enabled: boolean;
  discountPct: number;
  exitDetected: number;
  impressions: number;
  acceptances: number;
  rejections: number;
  acceptanceRatePct: number;
  checkoutRedirects: number;
  checkoutsStarted: number;
  paidOrders: number;
  recoveredRevenueBrl: number;
  totalDiscountBrl: number;
  avgDiscountBrl: number;
  recoveredAovBrl: number;
  incrementalProfitBrl: number;
  postCheckoutAbandonmentPct: number;
}

export interface ControlComparisonMetrics {
  treatmentVisitors: number;
  controlVisitors: number;
  treatmentPaidOrders: number;
  controlPaidOrders: number;
  treatmentConversionPct: number;
  controlConversionPct: number;
  incrementalLiftPct: number;
  estimatedBaselineOrdersPct: number;
}

export interface RecoveryDashboardSummary {
  totalExitIntents: number;
  totalImpressions: number;
  totalAcceptances: number;
  totalRejections: number;
  acceptanceRatePct: number;
  checkoutsRedirected: number;
  checkoutsStarted: number;
  paidOrders: number;
  recoveredConversionPct: number;
  recoveredRevenueBrl: number;
  recoveredAovBrl: number;
  avgDiscountBrl: number;
  totalDiscountBrl: number;
  incrementalProfitBrl: number;
  postCheckoutAbandonmentPct: number;
  controlComparison: ControlComparisonMetrics;
  byCycle: CycleMetrics[];
}
