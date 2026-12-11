import { round2 } from "./campaigns";
import type {
  AttributedOrderRecord,
  ControlComparisonMetrics,
  CycleMetrics,
  RecoveryCampaign,
  RecoveryDashboardSummary,
  RecoveryEventRecord,
  RecoverySettings,
} from "./types";

function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return round2((numerator / denominator) * 100);
}

export function computeRecoveryDashboardSummary(
  campaigns: RecoveryCampaign[],
  events: RecoveryEventRecord[],
  orders: AttributedOrderRecord[],
  settings: RecoverySettings,
): RecoveryDashboardSummary {
  const paidOrders = orders.filter((o) => o.status === "PAID");
  const recoveredPaidOrders = paidOrders.filter((o) => o.campaignId !== null);

  const byCycle: CycleMetrics[] = campaigns.map((campaign) => {
    const cEvents = events.filter((e) => e.campaignId === campaign.id);
    const exitDetected = cEvents.filter((e) => e.event === "exit_intent_detected").length;
    const impressions = cEvents.filter((e) => e.event === "offer_impression").length;
    const acceptances = cEvents.filter((e) => e.event === "offer_accepted").length;
    const rejections = cEvents.filter((e) => e.event === "offer_rejected").length;
    const checkoutRedirects = cEvents.filter((e) => e.event === "checkout_redirected").length;
    const checkoutsStarted = cEvents.filter((e) => e.event === "checkout_started").length;

    const cPaidOrders = recoveredPaidOrders.filter((o) => o.campaignId === campaign.id);
    const paidCount = cPaidOrders.length;
    const recoveredRevenueBrl = round2(cPaidOrders.reduce((sum, o) => sum + o.netBrl, 0));
    const totalDiscountBrl = round2(cPaidOrders.reduce((sum, o) => sum + o.discountBrl, 0));
    const totalCogsBrl = round2(
      cPaidOrders.reduce((sum, o) => sum + (o.cogsBrl || settings.unitCostBrl * o.itemCount), 0),
    );
    const avgDiscountBrl = paidCount > 0 ? round2(totalDiscountBrl / paidCount) : 0;
    const recoveredAovBrl = paidCount > 0 ? round2(recoveredRevenueBrl / paidCount) : 0;
    // Incremental profit = net revenue (already after discount) minus COGS minus shipping subsidy if any.
    const incrementalProfitBrl = round2(recoveredRevenueBrl - totalCogsBrl);
    const postCheckoutAbandonmentPct =
      checkoutsStarted > 0 ? round2(Math.max(0, ((checkoutsStarted - paidCount) / checkoutsStarted) * 100)) : 0;

    return {
      campaignId: campaign.id,
      cycleNumber: campaign.cycleNumber,
      name: campaign.name,
      enabled: campaign.enabled,
      discountPct: campaign.discountPct,
      exitDetected,
      impressions,
      acceptances,
      rejections,
      acceptanceRatePct: pct(acceptances, impressions),
      checkoutRedirects,
      checkoutsStarted,
      paidOrders: paidCount,
      recoveredRevenueBrl,
      totalDiscountBrl,
      avgDiscountBrl,
      recoveredAovBrl,
      incrementalProfitBrl,
      postCheckoutAbandonmentPct,
    };
  });

  const totalExitIntents = events.filter((e) => e.event === "exit_intent_detected").length;
  const totalImpressions = events.filter((e) => e.event === "offer_impression").length;
  const totalAcceptances = events.filter((e) => e.event === "offer_accepted").length;
  const totalRejections = events.filter((e) => e.event === "offer_rejected").length;
  const checkoutsRedirected = events.filter((e) => e.event === "checkout_redirected").length;
  const checkoutsStarted = events.filter((e) => e.event === "checkout_started" && e.campaignId !== null).length;

  const paidRecoveredCount = recoveredPaidOrders.length;
  const recoveredRevenueBrl = round2(recoveredPaidOrders.reduce((sum, o) => sum + o.netBrl, 0));
  const totalDiscountBrl = round2(recoveredPaidOrders.reduce((sum, o) => sum + o.discountBrl, 0));
  const totalCogsBrl = round2(
    recoveredPaidOrders.reduce((sum, o) => sum + (o.cogsBrl || settings.unitCostBrl * o.itemCount), 0),
  );
  const recoveredAovBrl = paidRecoveredCount > 0 ? round2(recoveredRevenueBrl / paidRecoveredCount) : 0;
  const avgDiscountBrl = paidRecoveredCount > 0 ? round2(totalDiscountBrl / paidRecoveredCount) : 0;

  // Control group vs treatment group analysis: estimates organic buyers who would have converted without discount.
  const treatmentVisitorsSet = new Set<string>();
  const controlVisitorsSet = new Set<string>();
  for (const ev of events) {
    if (ev.group === "control") controlVisitorsSet.add(ev.visitorId);
    else treatmentVisitorsSet.add(ev.visitorId);
  }
  for (const ord of orders) {
    if (ord.group === "control") controlVisitorsSet.add(ord.visitorId);
    else treatmentVisitorsSet.add(ord.visitorId);
  }

  const treatmentVisitors = treatmentVisitorsSet.size;
  const controlVisitors = controlVisitorsSet.size;
  const treatmentPaidOrders = paidOrders.filter((o) => o.group === "treatment").length;
  const controlPaidOrders = paidOrders.filter((o) => o.group === "control").length;
  const treatmentConversionPct = pct(treatmentPaidOrders, treatmentVisitors);
  const controlConversionPct = pct(controlPaidOrders, controlVisitors);
  const incrementalLiftPct = round2(treatmentConversionPct - controlConversionPct);
  const estimatedBaselineOrdersPct =
    treatmentConversionPct > 0
      ? round2(Math.min(100, (controlConversionPct / treatmentConversionPct) * 100))
      : 0;

  // Net incremental profit adjusts for baseline organic purchases when control-group data exists.
  const organicShare = controlVisitors > 0 ? Math.min(1, estimatedBaselineOrdersPct / 100) : 0;
  const rawContribution = recoveredRevenueBrl - totalCogsBrl;
  const incrementalProfitBrl = round2(rawContribution * (1 - organicShare) - totalDiscountBrl * organicShare);

  const controlComparison: ControlComparisonMetrics = {
    treatmentVisitors,
    controlVisitors,
    treatmentPaidOrders,
    controlPaidOrders,
    treatmentConversionPct,
    controlConversionPct,
    incrementalLiftPct,
    estimatedBaselineOrdersPct,
  };

  return {
    totalExitIntents,
    totalImpressions,
    totalAcceptances,
    totalRejections,
    acceptanceRatePct: pct(totalAcceptances, totalImpressions),
    checkoutsRedirected,
    checkoutsStarted,
    paidOrders: paidRecoveredCount,
    recoveredConversionPct: pct(paidRecoveredCount, totalImpressions),
    recoveredRevenueBrl,
    recoveredAovBrl,
    avgDiscountBrl,
    totalDiscountBrl,
    incrementalProfitBrl,
    postCheckoutAbandonmentPct:
      checkoutsStarted > 0
        ? round2(Math.max(0, ((checkoutsStarted - paidRecoveredCount) / checkoutsStarted) * 100))
        : 0,
    controlComparison,
    byCycle,
  };
}
