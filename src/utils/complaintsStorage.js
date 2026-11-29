import {buildInitialComplaintsForUser} from '../data/complaintsData.js';

const COMPLAINTS_STORAGE_KEY = 'pak_dispatched_complaints_v1';
const SEEDED_BUCKETS_KEY = 'pak_dispatched_complaints_seeded_v1';

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function getBucketKey(userId, accountType) {
  return `${accountType || 'shipper'}::${userId || 'guest'}`;
}

export function formatComplaintTimestamp(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} · ${hours}:${minutes} PKT`;
}

export function loadUserComplaints({userId, accountType, userName, organizationName}) {
  if (!userId || !accountType) return [];

  const allRecords = readJson(COMPLAINTS_STORAGE_KEY, []);
  const safeAll = Array.isArray(allRecords) ? allRecords : [];

  const seededMap = readJson(SEEDED_BUCKETS_KEY, {});
  const safeSeeded = seededMap && typeof seededMap === 'object' ? seededMap : {};
  const bucketKey = getBucketKey(userId, accountType);

  const userRecords = safeAll.filter(
    (item) => item.userId === userId && item.accountType === accountType
  );

  if (!safeSeeded[bucketKey] && userRecords.length === 0) {
    const starter = buildInitialComplaintsForUser({
      userId,
      accountType,
      userName,
      organizationName,
    });
    const nextAll = [...starter, ...safeAll];
    writeJson(COMPLAINTS_STORAGE_KEY, nextAll);
    writeJson(SEEDED_BUCKETS_KEY, {...safeSeeded, [bucketKey]: true});
    return starter;
  }

  if (!safeSeeded[bucketKey]) {
    writeJson(SEEDED_BUCKETS_KEY, {...safeSeeded, [bucketKey]: true});
  }

  return userRecords;
}

export function saveUserComplaint(complaint) {
  const allRecords = readJson(COMPLAINTS_STORAGE_KEY, []);
  const safeAll = Array.isArray(allRecords) ? allRecords : [];
  const nextAll = [complaint, ...safeAll];
  writeJson(COMPLAINTS_STORAGE_KEY, nextAll);
  return nextAll.filter(
    (item) =>
      item.userId === complaint.userId && item.accountType === complaint.accountType
  );
}

export function updateUserComplaint({userId, accountType, complaintId, updater}) {
  const allRecords = readJson(COMPLAINTS_STORAGE_KEY, []);
  const safeAll = Array.isArray(allRecords) ? allRecords : [];
  const nextAll = safeAll.map((item) => {
    if (
      item.id === complaintId &&
      item.userId === userId &&
      item.accountType === accountType
    ) {
      return updater(item);
    }
    return item;
  });
  writeJson(COMPLAINTS_STORAGE_KEY, nextAll);
  return nextAll.filter(
    (item) => item.userId === userId && item.accountType === accountType
  );
}
