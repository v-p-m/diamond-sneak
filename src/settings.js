// The settings of the player: how loud the music and the sound effects are, how
// fast the camera turns, and how the mouse turns it.

/** The sliders, as whole numbers, in the order of the settings dialog. The start values are the usual game. */
export const SETTINGS = {
  music: { min: 0, max: 10, start: 10 },
  effects: { min: 0, max: 10, start: 10 },
  camera: { min: 1, max: 10, start: 5 },
};

/** What a click on the picture does: lock the mouse, or nothing. The first is the start value. */
export const CAMERA_MODES = ['lock', 'drag'];

const values = {
  ...Object.fromEntries(Object.entries(SETTINGS).map(([name, { start }]) => [name, start])),
  cameraMode: CAMERA_MODES[0],
};

function isValid(name, value) {
  if (name === 'cameraMode') return CAMERA_MODES.includes(value);
  if (!Object.hasOwn(SETTINGS, name) || !Number.isInteger(value)) return false;
  return value >= SETTINGS[name].min && value <= SETTINGS[name].max;
}

/** Change a setting. Returns false, and changes nothing, if the value is wrong. */
export function setSetting(name, value) {
  if (!isValid(name, value)) return false;
  values[name] = value;
  return true;
}

/** All the settings, for the dialog and for saving. */
export const getSettings = () => ({ ...values });

/** Saves can be old or damaged. What is wrong keeps its start value. */
export function restoreSettings(saved) {
  if (saved === null || typeof saved !== 'object') return;
  for (const name of Object.keys(values)) setSetting(name, saved[name]);
}

/** The volume of the music or the effects, from 0 to 1. Even steps for the ear. */
export const getVolume = (name) => (values[name] / SETTINGS[name].max) ** 2;

/** How fast the camera turns. 1 is the usual speed. */
export const getCameraSpeed = () => values.camera / SETTINGS.camera.start;

/** Whether a click locks the mouse to the picture. */
export const usesMouseLock = () => values.cameraMode === 'lock';
