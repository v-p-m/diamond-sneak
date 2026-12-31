// Bilingual text (English / Finnish) and the active language.

export const STRINGS = {
  en: {
    title: 'Diamond Sneak',
    tagline: 'Sneak in, grab the diamonds, get away!',
    play: 'Play',
    menu: 'Menu',
    chooseHouse: 'Choose a house',
    house: 'House {number}',
    houseLocked: 'House {number} (locked), {difficulty}, {rooms} rooms',
    houseStars: 'House {number}, {difficulty}, {rooms} rooms, {stars} of 3 stars',
    'difficulty-1': 'Easy',
    'difficulty-2': 'Medium',
    'difficulty-3': 'Hard',
    rooms: '{rooms} rooms',
    diamonds: 'Diamonds: {found}/{total}',
    hide: '[E] Hide',
    leaveHiding: '[E] Leave Hiding',
    messUp: '[E] Mess up',
    escape: '[E] Escape!',
    unlock: '[E] Unlock',
    needKey: 'Find the key first!',
    lightOff: '[E] Lights off',
    keyFound: 'You have the key',
    keyMissing: 'Key not found yet',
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
    'hint-move': 'Walk with W, A, S, D or the arrow keys.',
    'hint-move-touch': 'Walk with the round joystick.',
    'hint-look': 'Drag with the mouse to look around.',
    'hint-look-touch': 'Drag the picture to look around.',
    'hint-diamonds': 'Collect all the diamonds!',
    'hint-light': 'The homeowner sees what is in the light on the floor. Stay out of it!',
    'hint-sneak': 'Hold Shift to sneak. Then nobody hears you!',
    'hint-sneak-touch': 'Tap Sneak and walk. Then nobody hears you!',
    'hint-jump': 'Press Space to jump. You can climb on boxes!',
    'hint-jump-touch': 'Tap Jump. You can climb on boxes!',
    'hint-hide': 'Go to a wardrobe, bed or sofa and press E to hide.',
    'hint-hide-touch': 'Go to a wardrobe, bed or sofa and tap the yellow button to hide.',
    'hint-mess': 'Press E next to the juice or the books. The homeowner will go and clean up!',
    'hint-mess-touch': 'Tap the yellow button next to the juice or the books. The homeowner will go and clean up!',
    'hint-key': 'One room is locked. Find the golden key!',
    'hint-robot': 'The robot vacuum beeps loudly if it bumps into you. Stay away or jump over it!',
    'hint-lights': 'Turn off the lights! In a dark room the homeowner sees only a little.',
    'hint-night-squeak': 'Turn off the lights, and do not step on the squeaky tiles. You can jump over them!',
    'hint-key-robot': 'The golden key opens the locked room. Watch out, a robot vacuum drives around the key!',
    'hint-two': 'Two people live here! Watch where both of them are looking.',
    challenge: 'Daily challenge',
    challengeDone: 'Done! A new challenge comes tomorrow.',
    badges: 'Badges: {count}',
    badgeWon: 'You won a badge! You have {count} now. A new challenge comes tomorrow.',
    badgeAgain: 'You did it again! A new badge waits for you tomorrow.',
    'twist-running': 'No running today! You can only sneak.',
    'twist-lights': 'The power is out! It is dark, and the homeowner sees only a little.',
    'twist-hiding': 'No hiding today! Stay out of the light on the floor.',
    'twist-messes': 'No messes today! Leave the juice and the books alone.',
    outfits: 'Outfits',
    hats: 'Hats',
    clothes: 'Clothes',
    outfitsHint: 'Get more stars to open new hats and clothes!',
    outfitsAllOpen: 'You have opened everything!',
    itemLocked: '{name} (locked, needs {stars} stars)',
    starTotal: '{stars} of {total} stars',
    newItems: 'New in Outfits: {items}!',
    done: 'Done',
    'hat-beanie': 'Beanie',
    'hat-cap': 'Cap',
    'hat-bunny': 'Bunny Ears',
    'hat-chef': 'Chef Hat',
    'hat-wizard': 'Wizard Hat',
    'hat-crown': 'Crown',
    'outfit-classic': 'Sneaky',
    'outfit-sport': 'Sporty',
    'outfit-bee': 'Bee',
    'outfit-dino': 'Dinosaur',
    'outfit-space': 'Space Suit',
    'outfit-hero': 'Superhero',
    'mode-easy': 'Mode: Easy',
    'mode-normal': 'Mode: Normal',
    'mode-hard': 'Mode: Hard',
    soundOff: 'Turn sound off',
    soundOn: 'Turn sound on',
    noWebgl: 'Oh no! This browser cannot show 3D games. Try another browser.',
    debugComplete: 'Debug: Simulate Level Complete',
    updateAvailable: 'A new version is ready!',
    updateNow: 'Update Now',
    storageSettings: 'Storage settings',
    consentTitle: 'Can we save your game?',
    consentText:
      'We can save your open houses, stars, badges, outfit, language and game mode on this device. Nothing is sent anywhere. If you say no, you can still play, but the game forgets your progress when you close it.',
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
    houseLocked: 'Talo {number} (lukittu), {difficulty}, {rooms} huonetta',
    houseStars: 'Talo {number}, {difficulty}, {rooms} huonetta, {stars}/3 tähteä',
    'difficulty-1': 'Helppo',
    'difficulty-2': 'Keskitaso',
    'difficulty-3': 'Vaikea',
    rooms: '{rooms} huonetta',
    diamonds: 'Timantit: {found}/{total}',
    hide: '[E] Piiloudu',
    leaveHiding: '[E] Poistu piilosta',
    messUp: '[E] Sotke',
    escape: '[E] Pakene!',
    unlock: '[E] Avaa lukko',
    needKey: 'Etsi ensin avain!',
    lightOff: '[E] Sammuta valot',
    keyFound: 'Sinulla on avain',
    keyMissing: 'Avain on vielä löytämättä',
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
    'hint-move': 'Kävele näppäimillä W, A, S, D tai nuolilla.',
    'hint-move-touch': 'Kävele pyöreällä ohjaimella.',
    'hint-look': 'Katso ympärillesi raahaamalla hiirellä.',
    'hint-look-touch': 'Katso ympärillesi vetämällä kuvaa.',
    'hint-diamonds': 'Kerää kaikki timantit!',
    'hint-light': 'Talon asukas näkee sen, mikä on lattian valokeilassa. Pysy poissa siitä!',
    'hint-sneak': 'Hiivi pitämällä Shift pohjassa. Silloin kukaan ei kuule sinua!',
    'hint-sneak-touch': 'Paina Hiivi ja kävele. Silloin kukaan ei kuule sinua!',
    'hint-jump': 'Hyppää välilyönnillä. Voit kiivetä laatikoiden päälle!',
    'hint-jump-touch': 'Paina Hyppää. Voit kiivetä laatikoiden päälle!',
    'hint-hide': 'Mene kaapin, sängyn tai sohvan luo ja piiloudu painamalla E.',
    'hint-hide-touch': 'Mene kaapin, sängyn tai sohvan luo ja piiloudu painamalla keltaista nappia.',
    'hint-mess': 'Paina E mehun tai kirjojen vieressä. Talon asukas lähtee siivoamaan!',
    'hint-mess-touch': 'Paina keltaista nappia mehun tai kirjojen vieressä. Talon asukas lähtee siivoamaan!',
    'hint-key': 'Yksi huone on lukossa. Etsi kultainen avain!',
    'hint-robot': 'Robotti-imuri piippaa kovaa, jos se törmää sinuun. Väistä sitä tai hyppää sen yli!',
    'hint-lights': 'Sammuta valot! Pimeässä huoneessa talon asukas näkee vain vähän matkaa.',
    'hint-night-squeak': 'Sammuta valot, äläkä astu narisevien laattojen päälle. Voit hypätä niiden yli!',
    'hint-key-robot': 'Kultainen avain avaa lukitun huoneen. Varo, robotti-imuri kiertää avainta!',
    'hint-two': 'Täällä asuu kaksi ihmistä! Katso, minne kumpikin katsoo.',
    challenge: 'Päivän haaste',
    challengeDone: 'Tehty! Uusi haaste tulee huomenna.',
    badges: 'Merkit: {count}',
    badgeWon: 'Voitit merkin! Merkkejä on nyt {count}. Uusi haaste tulee huomenna.',
    badgeAgain: 'Onnistuit taas! Uusi merkki odottaa sinua huomenna.',
    'twist-running': 'Tänään ei juosta! Voit vain hiipiä.',
    'twist-lights': 'Sähkökatko! On pimeää, ja talon asukas näkee vain vähän matkaa.',
    'twist-hiding': 'Tänään ei piilouduta! Pysy poissa lattian valokeilasta.',
    'twist-messes': 'Tänään ei sotketa! Jätä mehu ja kirjat rauhaan.',
    outfits: 'Asut',
    hats: 'Hatut',
    clothes: 'Vaatteet',
    outfitsHint: 'Kerää lisää tähtiä, niin saat uusia hattuja ja vaatteita!',
    outfitsAllOpen: 'Olet avannut kaiken!',
    itemLocked: '{name} (lukittu, tarvitset {stars} tähteä)',
    starTotal: '{stars}/{total} tähteä',
    newItems: 'Uutta asuissa: {items}!',
    done: 'Valmis',
    'hat-beanie': 'Pipo',
    'hat-cap': 'Lippis',
    'hat-bunny': 'Pupunkorvat',
    'hat-chef': 'Kokinhattu',
    'hat-wizard': 'Velhonhattu',
    'hat-crown': 'Kruunu',
    'outfit-classic': 'Hiippari',
    'outfit-sport': 'Pelipaita',
    'outfit-bee': 'Mehiläinen',
    'outfit-dino': 'Dinosaurus',
    'outfit-space': 'Avaruuspuku',
    'outfit-hero': 'Supersankari',
    'mode-easy': 'Tila: Helppo',
    'mode-normal': 'Tila: Tavallinen',
    'mode-hard': 'Tila: Vaikea',
    soundOff: 'Äänet pois',
    soundOn: 'Äänet päälle',
    noWebgl: 'Voi ei! Tämä selain ei näytä 3D-pelejä. Kokeile toista selainta.',
    debugComplete: 'Debug: Simuloi tason läpäisy',
    updateAvailable: 'Uusi versio on valmis!',
    updateNow: 'Päivitä nyt',
    storageSettings: 'Tallennusasetukset',
    consentTitle: 'Saammeko tallentaa pelisi?',
    consentText:
      'Voimme tallentaa avatut talot, tähdet, merkit, asun, kielen ja pelitilan tälle laitteelle. Mitään ei lähetetä minnekään. Jos vastaat ei, voit silti pelata, mutta peli unohtaa edistymisesi, kun suljet sen.',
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

/** Whether there is a text for a key. */
export function hasText(key) {
  return Object.hasOwn(STRINGS.en, key);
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
