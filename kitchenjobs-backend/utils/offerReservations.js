import cron from "node-cron";
import ApiError from "./ApiError.js";
import OfferCampaignReservation from "../models/OfferCampaignReservation.js";
import { sessionOptions } from "./mongoTransaction.js";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";

const RESERVATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
let task;

const normalizedCampaignKey = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 80);

export const buildOfferCampaignId = (accountType, campaignKey) =>
  `${accountType}:${normalizedCampaignKey(campaignKey)}`;

const userCounterKey = (userId) =>
  `u_${String(userId || "").replace(/[^a-zA-Z0-9]/g, "")}`;

export const offerRequiresReservation = (offer = {}) =>
  Number(offer.conditions?.maxRedemptions || 0) > 0 ||
  Number(offer.conditions?.perUserLimit || 0) > 0 ||
  offer.conditions?.audience === "new_customers";

const reservationCampaignId = ({
  accountType,
  campaignKey,
  userId,
  conditions,
}) => {
  const base = buildOfferCampaignId(accountType, campaignKey);
  const maxRedemptions = Number(conditions?.maxRedemptions || 0);
  const hasUserLimit =
    Number(conditions?.perUserLimit || 0) > 0 ||
    conditions?.audience === "new_customers";
  return maxRedemptions === 0 && hasUserLimit
    ? `${base}:${userCounterKey(userId)}`
    : base;
};

const findCampaign = (id, session) => {
  const query = OfferCampaignReservation.findById(id);
  if (session) query.session(session);
  return query;
};

export const reserveOfferRedemption = async ({
  accountType,
  campaignKey,
  userId,
  providerSessionId,
  planKey,
  conditions = {},
  session,
  now = new Date(),
}) => {
  const normalizedKey = normalizedCampaignKey(campaignKey);
  if (!normalizedKey) throw new ApiError(400, "Offer campaign is invalid.");
  const id = reservationCampaignId({
    accountType,
    campaignKey: normalizedKey,
    userId,
    conditions,
  });
  const existing = await findCampaign(id, session).lean();
  const prior = existing?.reservations?.find(
    (item) => item.providerSessionId === providerSessionId
  );
  if (prior) return prior;

  await OfferCampaignReservation.updateOne(
    { _id: id },
    {
      $setOnInsert: {
        _id: id,
        accountType,
        campaignKey: normalizedKey,
        activeCount: 0,
        userCounts: {},
        reservations: [],
      },
    },
    sessionOptions(session, { upsert: true })
  );

  const maxRedemptions = Math.max(0, Number(conditions.maxRedemptions || 0));
  const perUserLimit = Math.max(
    conditions.audience === "new_customers" ? 1 : 0,
    Number(conditions.perUserLimit || 0)
  );
  const counterKey = userCounterKey(userId);
  const userPath = `userCounts.${counterKey}`;
  const reservation = {
    campaignId: id,
    providerSessionId,
    userId: String(userId),
    planKey,
    status: "reserved",
    reservedAt: now,
    expiresAt: new Date(now.getTime() + RESERVATION_TTL_MS),
  };
  const filter = {
    _id: id,
    "reservations.providerSessionId": { $ne: providerSessionId },
    ...(maxRedemptions > 0 ? { activeCount: { $lt: maxRedemptions } } : {}),
    ...(perUserLimit > 0
      ? {
          $or: [
            { [userPath]: { $exists: false } },
            { [userPath]: { $lt: perUserLimit } },
          ],
        }
      : {}),
  };
  const update = {
    $inc: {
      activeCount: 1,
      [userPath]: 1,
    },
    $push: { reservations: reservation },
  };
  const reserved = await OfferCampaignReservation.findOneAndUpdate(
    filter,
    update,
    sessionOptions(session, { returnDocument: "after" })
  );
  if (!reserved) {
    const current = await findCampaign(id, session).lean();
    const idempotent = current?.reservations?.find(
      (item) => item.providerSessionId === providerSessionId
    );
    if (idempotent) return idempotent;
    throw new ApiError(
      409,
      "This limited offer has reached its redemption limit. Refresh pricing to continue with the regular price."
    );
  }
  return reservation;
};

export const redeemOfferReservation = async ({
  accountType,
  campaignKey,
  reservationId,
  providerSessionId,
  session,
  now = new Date(),
}) => {
  const id = reservationId || buildOfferCampaignId(accountType, campaignKey);
  const redeemed = await OfferCampaignReservation.updateOne(
    {
      _id: id,
      reservations: {
        $elemMatch: { providerSessionId, status: "reserved" },
      },
    },
    {
      $set: {
        "reservations.$.status": "redeemed",
        "reservations.$.redeemedAt": now,
      },
      $unset: { "reservations.$.expiresAt": 1 },
    },
    sessionOptions(session)
  );
  if (redeemed.modifiedCount) return true;
  const current = await findCampaign(id, session).lean();
  if (
    current?.reservations?.some(
      (item) =>
        item.providerSessionId === providerSessionId &&
        item.status === "redeemed"
    )
  ) {
    return true;
  }
  throw new ApiError(
    409,
    "The limited-offer reservation is no longer valid. Contact billing support with the payment order ID."
  );
};

export const releaseOfferReservation = async ({
  accountType,
  campaignKey,
  reservationId,
  providerSessionId,
  session,
}) => {
  const id = reservationId || buildOfferCampaignId(accountType, campaignKey);
  const campaign = await findCampaign(id, session).lean();
  const reservation = campaign?.reservations?.find(
    (item) =>
      item.providerSessionId === providerSessionId && item.status === "reserved"
  );
  if (!reservation) return false;
  const userPath = `userCounts.${userCounterKey(reservation.userId)}`;
  const released = await OfferCampaignReservation.updateOne(
    {
      _id: id,
      reservations: {
        $elemMatch: { providerSessionId, status: "reserved" },
      },
    },
    {
      $inc: { activeCount: -1, [userPath]: -1 },
      $pull: { reservations: { providerSessionId, status: "reserved" } },
    },
    sessionOptions(session)
  );
  return Boolean(released.modifiedCount);
};

export const runExpiredOfferReservationCleanup = async ({
  now = new Date(),
} = {}) => {
  const campaigns = await OfferCampaignReservation.find({
    reservations: {
      $elemMatch: { status: "reserved", expiresAt: { $lte: now } },
    },
  })
    .select("_id accountType campaignKey reservations")
    .limit(100)
    .lean();
  let released = 0;
  for (const campaign of campaigns) {
    const expired = (campaign.reservations || []).filter(
      (item) =>
        item.status === "reserved" &&
        item.expiresAt &&
        new Date(item.expiresAt) <= now
    );
    for (const reservation of expired) {
      if (
        await releaseOfferReservation({
          accountType: campaign.accountType,
          campaignKey: campaign.campaignKey,
          reservationId: campaign._id,
          providerSessionId: reservation.providerSessionId,
        })
      ) {
        released += 1;
      }
    }
  }
  return released;
};

export const startOfferReservationCleanup = () => {
  if (task) return;
  const schedule = process.env.OFFER_RESERVATION_CLEANUP_CRON || "*/15 * * * *";
  registerWorker("offer-reservation-cleanup", { schedule, critical: true, staleAfterMs: 45 * 60_000 });
  task = cron.schedule(
    schedule,
    () =>
      runTrackedWorker("offer-reservation-cleanup", () => runExpiredOfferReservationCleanup()).catch((error) =>
        console.error("Offer reservation cleanup failed:", error.message)
      )
  );
};

export const stopOfferReservationCleanup = () => {
  task?.stop();
  task = undefined;
  markWorkerStopped("offer-reservation-cleanup");
};
