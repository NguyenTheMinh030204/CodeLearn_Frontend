const LOGIN_LOCKOUT_STORAGE_KEY = 'codelearn_login_lockout';
const DEFAULT_LOCKOUT_SECONDS = 15 * 60;

type LockoutMap = Record<string, number>;

function normalizeKey(email: string): string {
  return email.trim().toLowerCase();
}

function readLockoutMap(): LockoutMap {
  try {
    const raw = sessionStorage.getItem(LOGIN_LOCKOUT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as LockoutMap) : {};
  } catch {
    return {};
  }
}

function writeLockoutMap(map: LockoutMap): void {
  try {
    if (Object.keys(map).length === 0) {
      sessionStorage.removeItem(LOGIN_LOCKOUT_STORAGE_KEY);
    } else {
      sessionStorage.setItem(LOGIN_LOCKOUT_STORAGE_KEY, JSON.stringify(map));
    }
  } catch {
    // Bỏ qua lỗi lưu storage ở chế độ trình duyệt bị hạn chế.
  }
}

export function getLoginLockoutRemainingSeconds(email: string): number {
  const key = normalizeKey(email);
  if (!key) return 0;

  const map = readLockoutMap();
  const lockedUntil = map[key];
  if (!lockedUntil) return 0;

  const remainingSeconds = Math.ceil((lockedUntil - Date.now()) / 1000);
  if (remainingSeconds <= 0) {
    delete map[key];
    writeLockoutMap(map);
    return 0;
  }

  return remainingSeconds;
}

export function setLoginLockout(email: string, durationSeconds: number): void {
  const key = normalizeKey(email);
  if (!key || durationSeconds <= 0) return;

  const map = readLockoutMap();
  map[key] = Date.now() + durationSeconds * 1000;
  writeLockoutMap(map);
}

export function clearLoginLockout(email: string): void {
  const key = normalizeKey(email);
  if (!key) return;

  const map = readLockoutMap();
  if (key in map) {
    delete map[key];
    writeLockoutMap(map);
  }
}

export function parseLockoutSecondsFromMessage(
  message: string,
  fallbackSeconds = DEFAULT_LOCKOUT_SECONDS
): number {
  const match = message.match(/(\d+)\s*phút/i);
  if (!match) return fallbackSeconds;
  const minutes = Number.parseInt(match[1], 10);
  return Number.isFinite(minutes) && minutes > 0 ? minutes * 60 : fallbackSeconds;
}

export function formatLockoutCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
