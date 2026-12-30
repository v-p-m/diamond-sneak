// Bilingual text (English / Finnish) and the active language.

const STRINGS = {
  en: {
    title: 'Diamond Sneak',
    tagline: 'Sneak in, grab the diamonds, get away!',
    play: 'Play',
    menu: 'Menu',
    chooseHouse: 'Choose a house',
    house: 'House {number}',
    houseLocked: 'House {number} (locked)',
    houseStars: 'House {number}, {stars} of 3 stars',
    diamonds: 'Diamonds: {found}/{total}',
    hide: '[E] Hide',
    leaveHiding: '[E] Leave Hiding',
    messUp: '[E] Mess up',
    escape: '[E] Escape!',
    needDiamonds: 'Find all the diamonds first!',
    goToDoor: 'You got them all! Run to the front door!',
    caught: 'Caught!',
    caughtMessage: 'Stay out of the light on the floor. Hide, or make a mess to keep the homeowner busy!',
    levelComplete: 'Level Complete!',
    tryAgain: 'Try Again',
    nextHouse: 'Next House',
    houseUnlocked: 'House {number} is open!',
    allComplete: 'You finished every house!',
    pause: 'Pause',
    paused: 'Paused',
    resume: 'Continue',
    startOver: 'Start Over',
    playAgain: 'Play Again',
    starsLeft: 'Stars you can still get:',
    'goal-escape': 'Escape with all the diamonds',
    'goal-unseen': 'Nobody sees you',
    'goal-fast': 'Finish in {time}',
    starYes: 'Star:',
    starNo: 'No star:',
    controls: 'Move: WASD or arrows · Sneak: Shift · Jump: Space · Action: E · Pause: P · Look: drag · Zoom: scroll',
    controlsTouch: 'Look: drag the picture · Zoom: pinch',
    sneak: 'Sneak',
    jump: 'Jump',
    soundOff: 'Turn sound off',
    soundOn: 'Turn sound on',
    noWebgl: 'Oh no! This browser cannot show 3D games. Try another browser.',
    debugComplete: 'Debug: Simulate Level Complete',
    updateAvailable: 'A new version is ready!',
    updateNow: 'Update Now',
    storageSettings: 'Storage settings',
    consentTitle: 'Can we save your game?',
    consentText:
      'We can save your open houses, stars and language on this device. Nothing is sent anywhere. If you say no, you can still play, but the game forgets your progress when you close it.',
    consentAccept: 'Yes, save',
    consentDecline: 'No thanks',
  },
  fi: {
    title: 'Timanttihiippari',
    tagline: 'Hiivi sisään, nappaa timantit ja livahda karkuun!',
    play: 'Pelaa',
    menu: 'Valikko',
    chooseHouse: 'Valitse talo',
    house: 'Talo {number}',
    houseLocked: 'Talo {number} (lukittu)',
    houseStars: 'Talo {number}, {stars}/3 tähteä',
    diamonds: 'Timantit: {found}/{total}',
    hide: '[E] Piiloudu',
    leaveHiding: '[E] Poistu piilosta',
    messUp: '[E] Sotke',
    escape: '[E] Pakene!',
    needDiamonds: 'Etsi ensin kaikki timantit!',
    goToDoor: 'Sait kaikki! Juokse ulko-ovelle!',
    caught: 'Jäit kiinni!',
    caughtMessage: 'Pysy poissa lattian valokeilasta. Piiloudu tai sotke, niin talon asukkaalle tulee puuhaa!',
    levelComplete: 'Taso läpäisty!',
    tryAgain: 'Yritä uudelleen',
    nextHouse: 'Seuraava talo',
    houseUnlocked: 'Talo {number} on auki!',
    allComplete: 'Läpäisit kaikki talot!',
    pause: 'Tauko',
    paused: 'Tauko',
    resume: 'Jatka',
    startOver: 'Aloita alusta',
    playAgain: 'Pelaa uudelleen',
    starsLeft: 'Nämä tähdet voit vielä saada:',
    'goal-escape': 'Pakene kaikkien timanttien kanssa',
    'goal-unseen': 'Kukaan ei näe sinua',
    'goal-fast': 'Ehdi ajassa {time}',
    starYes: 'Tähti:',
    starNo: 'Ei tähteä:',
    controls: 'Liiku: WASD tai nuolet · Hiivi: Shift · Hyppää: välilyönti · Toiminto: E · Tauko: P · Katso: raahaa · Zoomaa: rullaa',
    controlsTouch: 'Katso: vedä kuvaa · Zoomaa: nipistä',
    sneak: 'Hiivi',
    jump: 'Hyppää',
    soundOff: 'Äänet pois',
    soundOn: 'Äänet päälle',
    noWebgl: 'Voi ei! Tämä selain ei näytä 3D-pelejä. Kokeile toista selainta.',
    debugComplete: 'Debug: Simuloi tason läpäisy',
    updateAvailable: 'Uusi versio on valmis!',
    updateNow: 'Päivitä nyt',
    storageSettings: 'Tallennusasetukset',
    consentTitle: 'Saammeko tallentaa pelisi?',
    consentText:
      'Voimme tallentaa avatut talot, tähdet ja kielen tälle laitteelle. Mitään ei lähetetä minnekään. Jos vastaat ei, voit silti pelata, mutta peli unohtaa edistymisesi, kun suljet sen.',
    consentAccept: 'Kyllä, tallenna',
    consentDecline: 'Ei kiitos',
  },
};

const listeners = new Set();
let language = 'en';

export function isLanguage(value) {
  return Object.hasOwn(STRINGS, value);
}

/** Best guess for a first visit, before the player has chosen a language. */
export function detectLanguage() {
  return navigator.language?.toLowerCase().startsWith('fi') ? 'fi' : 'en';
}

export function getLanguage() {
  return language;
}

export function setLanguage(next) {
  if (!isLanguage(next)) return;
  language = next;
  listeners.forEach((listener) => listener(language));
}

export function toggleLanguage() {
  setLanguage(language === 'en' ? 'fi' : 'en');
}

export function onLanguageChange(listener) {
  listeners.add(listener);
}

/** Translate a key, filling {placeholders} from params. */
export function t(key, params = {}) {
  const text = STRINGS[language][key] ?? STRINGS.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match);
}

/** Fill in every element that has a data-i18n attribute. */
export function applyTranslations(root = document) {
  document.documentElement.lang = language;
  document.title = t('title');
  root.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
}
