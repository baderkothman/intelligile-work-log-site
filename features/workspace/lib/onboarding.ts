// The guided tour's completion flag. The app has no accounts: "per user" means per browser profile, the same place the
// user's workspace lives, so whoever sees their data also sees their tour progress. Finishing or skipping both count.
export const ONBOARDING_KEY = 'intelligile.onboarding.v1';

export function isOnboardingComplete(): boolean {
  try {
    const raw = window.localStorage.getItem(ONBOARDING_KEY);
    if (!raw) return false;
    const value: unknown = JSON.parse(raw);
    return typeof value === 'object' && value !== null && 'completedAt' in value;
  } catch { return false; }
}

export function markOnboardingComplete(now = new Date()) {
  try { window.localStorage.setItem(ONBOARDING_KEY, JSON.stringify({ version: 1, completedAt: now.toISOString() })); } catch { /* storage blocked: the tour may show again next visit */ }
}

export function resetOnboarding() {
  try { window.localStorage.removeItem(ONBOARDING_KEY); } catch { /* nothing stored */ }
}
