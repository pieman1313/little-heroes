/**
 * Every piece of text a grown-up sees, in one place so it can be translated later.
 * The child's screens have no text at all.
 */
export const strings = {
  appName: 'Little Heroes',

  gate: {
    open: 'Grown-ups: hold for 2 seconds',
    title: 'Grown-ups only',
    question: (a: number, b: number) => `${a} + ${b} = ?`,
    hint: 'Type the answer.',
    close: 'Close',
    erase: 'Erase',
    digit: (digit: number) => `${digit}`,
  },

  parent: {
    title: 'Grown-ups',
    backToGames: 'Back to games',
    nav: {
      child: 'Child',
      pictures: 'My Pictures',
      games: 'Games',
      sound: 'Sound',
      playtime: 'Play time',
      about: 'About',
    },
    savedNote: 'Changes are saved on this tablet right away.',
  },

  welcome: {
    title: 'Welcome to Little Heroes',
    body: 'Add your child’s name so the letter games can use it. Under Games you’ll find how each game is played. You can come back here any time: hold the gear on the home screen for 2 seconds.',
    skip: 'Skip for now',
    done: 'Done, start playing',
  },

  child: {
    title: 'Child',
    nameLabel: 'Name',
    namePlaceholder: 'Your child’s name',
    previewLabel: 'Games will show it like this:',
    previewEmpty: 'No name yet',
    nameHelp:
      'Letters games use capital letters. Romanian letters (Ă Â Î Ș Ț) are their own letters.',
    wordsTitle: 'Extra words',
    wordsHelp:
      'Family names and other words for Letters of My Name and Drive the Road, for example MAMA and TATA.',
    wordLabel: 'New word',
    wordPlaceholder: 'For example MAMA',
    add: 'Add',
    remove: (word: string) => `Remove ${word}`,
    noWords: 'No extra words yet.',
    usedByTitle: 'Which games use these',
    usedByNone: 'No game uses the name or the extra words yet.',
  },

  pictures: {
    title: 'My Pictures',
    help: 'Photos of family or of your child’s own toys, to use in the games. They stay on this tablet and are never uploaded.',
    add: 'Add photos',
    empty: 'No pictures yet.',
    delete: 'Delete',
    confirmDelete: 'Tap again to delete',
    deleteLabel: (n: number) => `Delete picture ${n}`,
    cropTitle: 'Position the photo',
    cropHelp: 'Drag the photo to choose the square that’s kept. Use the slider to zoom.',
    zoom: 'Zoom',
    cancel: 'Cancel',
    save: 'Use this photo',
    saving: 'Saving…',
    queued: (n: number) =>
      n === 1 ? '1 more photo after this one' : `${n} more photos after this one`,
    failed: 'That photo couldn’t be opened. Try another one.',
    picture: (n: number) => `Picture ${n}`,
    slotsTitle: 'Where pictures can appear',
    slotsHelp: 'Choose which photos each game uses on that game’s page:',
    slotLine: (label: string, max: number) => `${label} (up to ${max})`,
  },

  games: {
    title: 'Games',
    help: 'Tap a game to see how it’s played and to choose its level and pictures. Most games also move up or down a level by themselves as your child plays.',
    howToPlay: 'How to play',
    everyGame:
      'In every game, hold the house in the top-left corner for a second to go back to the games. If nothing happens for a while, a hand shows the next move.',
    open: (title: string) => `Settings for ${title}`,
    back: 'All games',
    levelTitle: 'Level',
    levelCurrent: 'current',
    levelSummary: (level: number, total: number) => `Level ${level} of ${total}`,
    reset: 'Reset to level 1',
    slotsTitle: 'Pictures',
    slotHelp: (max: number) =>
      `Choose up to ${max} from My Pictures. The game fills in the rest with its own art.`,
    slotEmpty: 'No pictures chosen. The game uses its own art.',
    slotFull: (max: number) => `This slot is full (${max}).`,
    noPictures: 'Add photos in My Pictures first.',
    goToPictures: 'Go to My Pictures',
    clear: 'Clear',
    moveEarlier: 'Move earlier',
    moveLater: 'Move later',
    removeFromSlot: 'Remove',
    choose: 'Tap pictures to add them:',
    chosen: 'Chosen',
    ruleAuto: (up: number, down: number) =>
      `The level moves up by itself after ${up} great rounds in a row, and down after ${down} hard ones. Choosing a level here always works too.`,
    ruleManual: 'This game’s level only changes when you choose one here.',
    recentTitle: 'Rounds since the level last changed',
    recentNone: 'No finished rounds at this level yet.',
    rating: { great: 'great', ok: 'ok', hard: 'hard' },
    toNext: (n: number) =>
      n === 1
        ? 'One more great round moves it up a level.'
        : `${n} more great rounds in a row move it up a level.`,
    atTop: 'This is the top level.',
    lastRound: 'Last round',
    sharedTitle: 'Shared settings this game uses',
    sharedHelp: 'These are set for all the games at once, on their own pages.',
    sharedName: 'Name',
    sharedWords: 'Extra words',
    sharedMusic: 'Music volume',
    sharedVolume: 'Volume',
    sharedPlayTime: 'Play time',
    notSet: 'not set yet',
    noWords: 'none yet',
    volumeEveryGame: 'Every game’s sounds play at this volume.',
    playTimeLimit: (minutes: number) => `${minutes} minutes a day, counted across all the games.`,
    playTimeNone: 'No daily limit.',
    change: (page: string) => `Change on ${page}`,
  },

  sound: {
    title: 'Sound',
    volume: 'Volume',
    music: 'Music volume',
    test: 'Test',
    help: 'Sound plays even when the iPad is in silent mode, so use these to turn it down.',
    volumeEveryGame: 'Volume applies to every game’s sounds.',
    musicUsedBy: 'Music volume is used by:',
    musicUsedByNone: 'No game plays music yet.',
  },

  playtime: {
    title: 'Play time',
    help: 'Time spent in any of the games counts. When today’s time is used up, the home screen shows a sleeping hero instead of the games until tomorrow.',
    limit: 'Limit play time each day',
    minutes: 'Minutes per day',
    less: 'Less',
    more: 'More',
    minutesValue: (n: number) => `${n} min`,
    usedToday: (used: number, total: number) => `Used today: ${used} of ${total} min`,
    usedTodayNoLimit: (used: number) => `Played today: ${used} min`,
    addTime: (n: number) => `Add ${n} minutes today`,
    resetToday: 'Start today over',
  },

  about: {
    title: 'About',
    version: 'Version',
    built: 'Built',
    storage: 'Storage used',
    storageValue: (used: string, quota: string) => `${used} of ${quota}`,
    storageUnknown: 'Unknown',
    persistent: 'Kept safe from clean-up',
    yes: 'Yes',
    no: 'No (the browser may clear it when space runs low)',
    pictures: 'Pictures',
    privacy:
      'Everything you enter stays on this tablet. The app makes no network requests except to its own site, has no ads, accounts or tracking.',
    installTitle: 'Installing on a tablet',
    install: [
      'iPad: open the app’s link in Safari, tap Share, then Add to Home Screen, then Add. Open it from the new icon: it runs full screen and works offline.',
      'Android tablet: open the link in Chrome and tap Install when it’s offered, or open the ⋮ menu and choose Add to home screen, then Install.',
      'Keep your child inside the app: on an iPad use Guided Access (Settings → Accessibility → Guided Access, then triple-click the top button in the app). On Android use App pinning (search Settings for “pin”).',
      'Updates download by themselves and are applied the next time the home screen shows. To update right away, close the app completely and open it again.',
      'Deleting the app from the home screen deletes the name, pictures and progress on this tablet.',
    ],
  },
} as const;
