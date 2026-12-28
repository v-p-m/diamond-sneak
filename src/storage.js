// Consent-gated save data. Nothing is written to localStorage until the player
// accepts, so the existence of the save entry is itself the record of consent.

const SAVE_KEY = 'diamond-sneak:save';

let consent = false;

/** Return the saved data, or null when there is none or it is unreadable. */
export function loadSave() {
  try {
    const save = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (save === null || typeof save !== 'object') return null;
    consent = true;
    return save;
  } catch {
    // Storage is blocked by the browser, or the entry is corrupted.
    return null;
  }
}

export function hasConsent() {
  return consent;
}

export function acceptStorage() {
  consent = true;
}

/** Withdraw consent and erase anything saved earlier. */
export function declineStorage() {
  consent = false;
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Storage is blocked, so there is nothing to erase.
  }
}

/** Save the data if the player has consented; otherwise do nothing. */
export function writeSave(data) {
  if (!consent) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Storage is full or blocked. The game still works for this session.
  }
}
