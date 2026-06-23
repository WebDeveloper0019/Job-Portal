import PendingRegistration from "../models/pendingRegistration.model.js";
import { getRedisClient, isRedisReady } from "../config/redis.js";

const phoneKey = (phone) => `pending-registration:phone:${phone}`;
const emailKey = (email) => `pending-registration:email:${email}`;

const normalizeDates = (registration) => ({
  ...registration,
  otpExpiresAt:
    registration.otpExpiresAt instanceof Date
      ? registration.otpExpiresAt.toISOString()
      : registration.otpExpiresAt,
  createdAt:
    registration.createdAt instanceof Date
      ? registration.createdAt.toISOString()
      : registration.createdAt,
});

export const savePendingRegistration = async (registration, ttlSeconds) => {
  if (isRedisReady()) {
    const redis = getRedisClient();
    const payload = normalizeDates({
      ...registration,
      attempts: 0,
      createdAt: new Date(),
    });

    await redis
      .multi()
      .set(phoneKey(registration.phone), JSON.stringify(payload), "EX", ttlSeconds)
      .set(emailKey(registration.email), registration.phone, "EX", ttlSeconds)
      .exec();

    return payload;
  }

  await PendingRegistration.deleteMany({
    $or: [{ email: registration.email }, { phone: registration.phone }],
  });

  return PendingRegistration.create(registration);
};

export const deletePendingRegistration = async ({ phone, email, id }) => {
  if (isRedisReady()) {
    const redis = getRedisClient();
    const keys = [];

    if (phone) keys.push(phoneKey(phone));
    if (email) keys.push(emailKey(email));

    if (keys.length) await redis.del(keys);
    return;
  }

  if (id) {
    await PendingRegistration.deleteOne({ _id: id });
  } else if (phone || email) {
    await PendingRegistration.deleteMany({
      $or: [{ phone }, { email }].filter((item) => Object.values(item)[0]),
    });
  }
};

export const deleteExistingPendingRegistrations = async ({ phone, email }) => {
  if (isRedisReady()) {
    const redis = getRedisClient();
    const existingPhoneByEmail = email ? await redis.get(emailKey(email)) : null;
    const keys = [];

    if (phone) keys.push(phoneKey(phone));
    if (email) keys.push(emailKey(email));
    if (existingPhoneByEmail) keys.push(phoneKey(existingPhoneByEmail));

    if (keys.length) await redis.del([...new Set(keys)]);
    return;
  }

  await PendingRegistration.deleteMany({
    $or: [{ email }, { phone }],
  });
};

export const getPendingRegistrationByPhone = async (phone) => {
  if (isRedisReady()) {
    const raw = await getRedisClient().get(phoneKey(phone));
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    return {
      ...parsed,
      otpExpiresAt: new Date(parsed.otpExpiresAt),
      createdAt: parsed.createdAt ? new Date(parsed.createdAt) : undefined,
    };
  }

  return PendingRegistration.findOne({ phone }).select("+passwordHash +otpHash");
};

export const incrementPendingRegistrationAttempts = async (registration) => {
  if (isRedisReady()) {
    const redis = getRedisClient();
    const key = phoneKey(registration.phone);
    const updated = {
      ...registration,
      attempts: Number(registration.attempts || 0) + 1,
    };
    const ttl = await redis.ttl(key);

    if (ttl > 0) {
      await redis.set(key, JSON.stringify(normalizeDates(updated)), "EX", ttl);
    } else {
      await redis.set(key, JSON.stringify(normalizeDates(updated)));
    }

    return updated;
  }

  registration.attempts += 1;
  await registration.save();
  return registration;
};
