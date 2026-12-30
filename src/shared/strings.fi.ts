// Finnish user interface text. Same shape as the English table in
// strings.ts (the type checks it); keep the two in step.
import type {Strings} from './strings';

export const fi: Strings = {
  appName: 'Lever',

  project: {
    fileType: 'Lever-ratatiedosto',
    untitled: 'Uusi rata',
    openTitle: 'Avaa rata',
    saveAsTitle: 'Tallenna rata nimellä',
    exportTitle: 'Tallenna radasta kopio',
    importTitle: 'Tuo rata uutena kopiona',
    restoreTitle: 'Palauta varmuuskopio',
    z21FileType: 'Z21-sovelluksen rata',
    importZ21Title: 'Tuo ohjauspöytä Z21-sovelluksesta',
    z21Failed: 'Z21-tiedostoa ei voitu tuoda.',
    z21Imported: (stations: number) =>
      `Z21-sovelluksesta tuotiin ${stations} ${stations === 1 ? 'asema' : 'asemaa'} uutena ratana. Tallenna se, jos haluat säilyttää sen. Tarkista se kohdasta Muokkaa rataa → Ongelmat ennen ajamista.`,
    z21Issues: {
      duplicatePage: (page: string, of: string) =>
        `Sivu ”${page}” ohitettiin: kaikki sen vaihteet ovat myös sivulla ”${of}”.`,
      unknownControl: (type: number, count: number) =>
        `${count} ${count === 1 ? 'tuntematon kohde' : 'tuntematonta kohdetta'} (tyyppi ${type}) ohitettiin.`,
      oddAngle: (page: string, count: number) =>
        `${count} ${count === 1 ? 'kohde' : 'kohdetta'} sivulla ”${page}” on kulmassa, jota Lever ei osaa piirtää. Ohitettiin.`,
      invalidAddress: (page: string, address: number) =>
        `Osoite ${address} sivulla ”${page}” ei ole kelvollinen lisälaiteosoite. Kohteella ei nyt ole osoitetta.`,
      routesNotImported: (count: number) =>
        `${count} ${count === 1 ? 'kulkutiepainike' : 'kulkutiepainiketta'} jäi tuomatta: Lever laskee kulkutiet itse (taso 2).`,
      signalsAssumed: (count: number) =>
        `${count} ${count === 1 ? 'opastin tuotiin' : 'opastinta tuotiin'} kaksiopasteisina pääopastimina, ja Z21-sovelluksen ensimmäinen tila tulkittiin opasteeksi Aja. Testaa ne.`,
    },
    noBackups:
      'Varmuuskopioita on vain radalla, joka on tallennettu tiedostoksi ja avattu muokattavaksi.',
    saveFailed: 'Rataa ei voitu tallentaa.',
    openFailed: (path: string) => `Tiedostoa ”${path}” ei voitu avata.`,
    openedReadOnly:
      'Rata on muokattavana toisessa Leverissä, joten se avattiin tässä vain luettavaksi.',
    lockedBy: (host: string) =>
      `Auki koneella: ${host}. Sulje se siellä, jos haluat muokata tässä.`,
    migrated: (version: number) =>
      `Rata on tehty Leverin vanhemmalla versiolla (muoto ${version}). Se on päivitetty, ja alkuperäinen on tallessa varmuuskopioissa.`,
    saveBeforeQuit: 'Tallennetaanko uusi rata ennen sulkemista?',
    saveBeforeReplace: 'Tallennetaanko uusi rata ennen toisen avaamista?',
    unsavedDetail:
      'Sitä ei ole vielä tallennettu tiedostoon. Jos et tallenna, se katoaa.',
    saveFailedClose: 'Radan viimeisimpiä muutoksia ei voitu tallentaa.',
    saveFailedCloseDetail: 'Jos jatkat tallentamatta, nämä muutokset katoavat.',
    tryAgain: 'Yritä uudelleen',
    discardChanges: 'Hylkää muutokset',
    save: 'Tallenna…',
    dontSave: 'Älä tallenna',
    cancel: 'Peruuta',
    errors: {
      notAProject: 'Tämä ei ole Leverin ratatiedosto.',
      newerVersion:
        'Rata on tehty Leverin uudemmalla versiolla. Päivitä Lever, niin voit avata sen.',
      missingMigration: (version: number) =>
        `Lever ei osaa päivittää muodon ${version} ratoja.`,
      invalid: (details: string) =>
        `Tiedosto on vioittunut tai sitä on muokattu käsin:\n${details}`,
    },
  },

  menu: {
    file: 'Tiedosto',
    newProject: 'Uusi rata',
    open: 'Avaa…',
    save: 'Tallenna',
    saveAs: 'Tallenna nimellä…',
    exportCopy: 'Tallenna kopio…',
    importCopy: 'Tuo uutena kopiona…',
    importZ21: 'Tuo Z21-sovelluksesta…',
    restoreBackup: 'Palauta varmuuskopio…',
    quit: 'Lopeta',
    view: 'Näytä',
    zoomIn: 'Suurenna',
    zoomOut: 'Pienennä',
    resetZoom: 'Todellinen koko',
    fullScreen: 'Koko näyttö',
    developerTools: 'Kehittäjän työkalut',
    help: 'Ohje',
    about: 'Tietoja Leveristä',
  },

  about: {
    title: 'Tietoja Leveristä',
    detail: (version: string) =>
      `Versio ${version}\n\nPienoisrautatien ohjauspöytä Z21-yhteensopivalle keskusyksikölle.\nMIT-lisenssi.`,
  },

  connection: {
    disconnected: 'Ei yhteyttä',
    connecting: 'Yhdistetään…',
    connected: 'Yhdistetty',
    reconnecting: 'Yhteys katkesi, yritetään uudelleen…',
    interrupted: 'Yhteydessä katko, kysytään uudelleen…',
    centralUnit: 'Keskusyksikkö',
    address: 'IP-osoite',
    port: 'Portti',
    connect: 'Yhdistä',
    firmware: (version: string) => `Laiteohjelmisto ${version}`,
    unknownDevice: 'Keskusyksikkö ei kertonut tyyppiään',
  },

  hardwareTypes: {
    0x200: 'Z21 (musta, 2012)',
    0x201: 'Z21 (musta, 2013)',
    0x202: 'SmartRail',
    0x203: 'z21 (valkoinen)',
    0x204: 'z21 start',
    0x211: 'Z21 XL',
  } as Record<number, string>,

  trackStatus: {
    unknown: 'Radan tila ei tiedossa',
    normal: 'Ajovirta päällä',
    emergencyStop: 'Hätäpysäytys',
    powerOff: 'Ajovirta pois',
    shortCircuit: 'OIKOSULKU',
    programming: 'Ohjelmointitila',
  },

  stop: {
    button: 'STOP',
    buttonHint: (key: string) => `Pysäytä kaikki junat (${key})`,
    powerOn: 'Ajovirta päälle',
    powerOff: 'Ajovirta pois',
    resume: 'Jatka',
    // Second line of the track status while stopped: it is the resume button.
    clickToResume: 'Jatka napsauttamalla',
    clickToPowerOn: 'Kytke ajovirta napsauttamalla',
  },

  settings: {
    title: 'Asetukset',
    theme: 'Värit',
    themeSystem: 'Sama kuin Windowsissa',
    themeLight: 'Vaalea',
    themeDark: 'Tumma',
    language: 'Kieli',
    languageNames: {en: 'English', fi: 'Suomi'} as Record<string, string>,
    languageHelp: 'Leverin ikkunat latautuvat uudelleen uudella kielellä.',
    protocolLog: 'Protokollaloki (vianetsintään)',
    devTools: 'Kehittäjätyökalut',
    devToolsHelp:
      'Näyttää yläpalkissa painikkeet Ilmaisimet, Lisälaitetesti ja Protokollaloki.',
    quickKeys: 'Pikanäppäimet',
    quickKeysHelp:
      'Toimivat kaikissa ikkunoissa, paitsi kun kirjoitat tekstikenttään ja kun Asetukset on auki (näytön STOP-painike toimii aina). Kirjaimet toimivat Shiftin kanssa tai ilman.',
    quickKeyActions: {
      stop: 'STOP',
      resume: 'Ajovirta päälle / jatka',
      trackPowerOff: 'Ajovirta pois',
      undoRoute: 'Kumoa viimeisin kulkutie',
      newRoute: 'Uusi kulkutie',
      fitView: 'Sovita näkymään',
    } as Record<string, string>,
    changeKey: 'Vaihda',
    cancelKey: 'Peruuta',
    removeKey: 'Poista',
    pressKey: 'Paina näppäintä…',
    keyTaken: (action: string) =>
      `Näppäin on jo käytössä toiminnolle ”${action}”.`,
    keyWithModifier: 'Valitse näppäin ilman Ctrl-, Alt- tai Windows-näppäintä.',
    noKey: 'Ei mitään',
  },

  protocolLog: {
    title: 'Protokollaloki',
    empty: 'Lokissa ei ole vielä mitään.',
    clear: 'Tyhjennä',
  },

  errors: {
    invalidPort: 'Anna portti väliltä 1–65535.',
    invalidHost: 'Anna keskusyksikön IP-osoite.',
    invalidTurnoutNumber: 'Anna vaihteen numero väliltä 1–2048.',
  },

  // The eight grid directions as arrows (screen up = north).
  directionArrows: {
    E: '→',
    NE: '↗',
    N: '↑',
    NW: '↖',
    W: '←',
    SW: '↙',
    S: '↓',
    SE: '↘',
  } as Record<string, string>,

  windows: {
    open: 'Uusi ikkuna',
    openHelp:
      'Avaa tämä näkymä uuteen ikkunaan, esimerkiksi toiselle näytölle. Lever avaa ikkunansa seuraavalla kerralla samoille paikoille.',
  },

  trains: {
    holds: {
      signalAtStop: 'opastin näyttää Seis',
      occupiedAhead: 'edessä oleva raideosuus on varattu',
      enteredOccupied: 'ajoi varatulle raideosuudelle',
      endOfTrack: 'raide päättyy edessä',
      turnoutAgainst: 'edessä oleva vaihde on väärässä asennossa',
      turnoutUnknown: 'edessä olevan vaihteen asento ei ole tiedossa',
    } as Record<string, string>,
    autoStates: {
      waiting: 'Odottaa',
      routing: 'Kulkutietä asetetaan',
      running: 'Ajaa',
      stopping: 'Pysähtyy',
      dwelling: 'Pysähdyksellä',
      done: 'Perillä',
    } as Record<string, string>,
    autoReasons: {
      paused: 'automaatio keskeytetty',
      noLoco: 'ei veturia',
      directionUnknown:
        'kulkusuunta ei vielä tiedossa: aja juna käsin yksi raideosuus ensin',
      notLevel4: 'vain tason 4 alueilla',
      noRoute: 'sinne ei ole kulkutietä',
      occupied: 'reitti on varattu',
      conflict: 'toinen kulkutie on tiellä',
      routeFailed: 'kulkutie ei asettunut',
    } as Record<string, string>,
    loco: 'Veturi',
    noLoco: 'ei veturia',
    speed: 'Nopeus',
    where: 'Missä',
    state: 'Tila',
    driver: 'Kuljettaja',
    held: (reason: string) =>
      `Pysäytetään: ${fi.trains.holds[reason] ?? reason}`,
    directionUnknown: 'kulkusuunta ei tiedossa',
    kmh: (kmh: number) => `${kmh} km/h`,
    driveTo: 'Aja kohteeseen',
    chooseBlock: 'Valitse raideosuus…',
    schedule: 'Aikataulu',
    chooseSchedule: 'Valitse aikataulu…',
    stop: 'Pysäytä',
    pause: 'Keskeytä automaatio',
    resume: 'Jatka automaatiota',
    paused: 'Automaatio keskeytetty',
    unlabelled: 'Varattu, ei junanumeroa',
  },
  locos: {
    title: 'Veturit ja aikataulut',
    short: 'Veturit',
    help: 'Lever ajaa vetureita tasolla 3 (junan pysäyttäminen) ja tasolla 4 (automaattinen ajo) tässä asetetuilla nopeuksilla ja kiihtyvyyksillä, kuten Throttlen ajokahva. Liitä veturi junaan napsauttamalla junan varaamaa raidetta.',
    add: 'Lisää veturi',
    empty: 'Ei vielä vetureita.',
    newName: 'Uusi veturi',
    name: 'Nimi',
    address: 'Osoite',
    speedSteps: 'Ajoportaat',
    maxSpeed: 'Huippunopeus (km/h)',
    acceleration: 'Kiihtyvyys (km/h sekunnissa)',
    braking: 'Jarrutus (km/h sekunnissa)',
    cruise: 'Matkanopeus (km/h, taso 4)',
    approach: 'Lähestymisnopeus (km/h, taso 4)',
    notes: 'Muistiinpanot',
    remove: 'Poista',
    brakingTime: (seconds: number) =>
      `Matkanopeudesta se pysähtyy noin ${seconds} sekunnissa.`,
    schedules: 'Aikataulut',
    schedulesHelp:
      'Aikataulu on luettelo raideosuuksista, joille automaattinen juna (taso 4) ajetaan vuorollaan, ja odotusaika kullakin.',
    addSchedule: 'Lisää aikataulu',
    newSchedule: 'Uusi aikataulu',
    noSchedules: 'Ei vielä aikatauluja.',
    stops: 'Pysähdykset',
    addStop: 'Lisää pysähdys',
    dwell: 'Odotus (s)',
    repeat: 'Aloita alusta viimeisen pysähdyksen jälkeen',
  },
  traffic: {
    title: 'Liikenne',
    tab: 'Liikenne',
    more: 'Lisää',
    less: 'Vähemmän',
    noRoutesHere:
      'Kulkutiet vaativat alueen, jonka taso on 2 tai korkeampi (Tasot).',
    occupied: 'Junat ja varatut raideosuudet',
    noOccupied: 'Yksikään raideosuus ei ole varattu.',
    train: 'Juna',
    block: 'Raideosuus',
    station: 'Liikennepaikka',
    noLabel: 'ei numeroa',
  },
  routes: {
    title: 'Kulkutiet',
    none: 'Ei asetettuja kulkuteitä.',
    fold: 'Piilota',
    newRoute: 'Uusi kulkutie',
    undoLast: 'Kumoa viimeisin kulkutie',
    clickStart:
      'Napsauta kulkutien alkupistettä: opastinta, vaihdetta, kulkutiepistettä tai liikennepaikan rajaa.',
    clickEnd: (start: string) =>
      `Alkupiste: ${start}. Napsauta kulkutien loppupistettä tai kulkutiepistettä, jonka kautta kulkutie kulkee.`,
    notFound: {
      noPath:
        'Näiden kohtien välillä ei ole kulkutietä (opastimen ohi kuljetaan vain sen suuntaan).',
      notRoutePoint:
        'Kulkutien alku- ja loppupiste on opastin, vaihde, kulkutiepiste tai liikennepaikan raja.',
      samePoint: 'Alku- ja loppupiste ovat sama kohta.',
    } as Record<string, string>,
    via: (points: string) => `kautta ${points}`,
    options: 'Yhtä hyvät kulkutiet',
    option: (n: number) => `Kulkutie ${n}`,
    tie: 'Nämä kulkutiet ovat yhtä hyviä. Valitse yksi; se näytetään kaaviossa.',
    summary: (turnouts: number, areas: string[]) =>
      `${turnouts} ${turnouts === 1 ? 'vaihde' : 'vaihdetta'}; alueet: ${areas.join(', ')}.`,
    startLevel1:
      'Kulkutiet alkavat tason 2 alueelta. Vaihda taso kohdassa Tasot, jos haluat käyttää kulkuteitä täällä.',
    levelNotAvailable:
      'Kulkutie kulkee alueen kautta, jonka taso ei ole vielä käytettävissä.',
    level1Warning: (areas: string) =>
      `Osa kulkutiestä on tason 1 alueella (${areas}), jossa kulkutielogiikkaa tai suojausta ei ole tarkoitus olla. Siellä se asetetaan tavalliseen tapaan.`,
    manualList: (turnouts: string) =>
      `Keskittämättömät vaihteet, käännä käsin: ${turnouts}.`,
    set: 'Aseta kulkutie',
    cancels: (routes: string) =>
      `Tämän kulkutien asettaminen purkaa kulkutiet ${routes} (niillä on yhteisiä raiteita tai vaihteita).`,
    crosses: (routes: string, at: string) =>
      `Kulkutie risteää kulkuteiden ${routes} kanssa kohdassa ${at}. Molemmat voi asettaa, mutta niillä kulkevat junat kohtaisivat siellä.`,
    crossQuestion: 'Asetetaanko kulkutie, vaikka se risteää toisen kanssa?',
    occupiedQuestion: 'Asetetaanko kulkutie varatun raideosuuden yli?',
    occupiedOnRoute: (blocks: string) =>
      `Kulkutiellä on varattu raideosuus (taso 3): ${blocks}. Lever asettaa sen vain, jos vahvistat.`,
    conflictLevel3: (routes: string) =>
      `Toinen kulkutie käyttää näitä raiteita tasolla 3: ${routes}. Pura se ensin.`,
    crossConfirm: 'Aseta silti',
    crossBack: 'Takaisin',
    save: 'Tallenna…',
    saveName: 'Nimi',
    saveConfirm: 'Tallenna kulkutie',
    saved: 'Tallennetut kulkutiet',
    show: 'Näytä',
    deleteSaved: 'Poista',
    states: {
      setting: 'Asetetaan… (vaihteet kääntyvät)',
      set: 'Asetettu',
      failed: (turnout: string) => `Ei asetettu: ${turnout} ei kääntynyt`,
      unconfirmed: 'Ei varmistettu: odotetaan keskusyksikköä',
    },
    manualToSet: (turnouts: string) => `Käännä käsin: ${turnouts}.`,
    release: 'Pura',
    cancelRoute: 'Pura',
    fromHere: 'Kulkutie alkaa tästä',
    endHere: 'Kulkutie päättyy tähän',
    viaHere: 'Kulkutie tämän kautta',
    followExit: 'Siirry toiseen päähän',
  },

  // Layout views: canvases with station frames and drawn lines.
  full: {
    title: 'Näkymä',
    newName: (n: number) => `Näkymä ${n}`,
    add: 'Näkymä',
    tabsLabel: 'Näkymät ja asemat',
    name: 'Nimi',
    remove: 'Poista näkymä',
    editHelp:
      'Näkymässä näkyvät asemat, joille piirrät kehyksen, ja niitä yhdistävät piirtämäsi viivat. Avaa näkymä omaan ikkunaansa painikkeella Uusi ikkuna, esimerkiksi yksi näkymä kullekin näytölle.',
    tools: 'Näkymän työkalut',
    select: 'Valitse',
    line: 'Viiva',
    frameFor: 'Kehys asemalle',
    selectHelp:
      'Siirrä kehystä vetämällä sitä tai sen otsikkoa, muuta kokoa vetämällä kulmasta. Avaa asema kaksoisnapsauttamalla sen otsikkoa.',
    frameHelp: 'Piirrä kehys vetämällä pohjalla. Asema sovitetaan sen sisään.',
    lineHelp:
      'Lisää pisteitä napsauttamalla; napsautus liikennepaikan rajan lähellä kiinnittää viivan siihen. Lopeta rajaan, napsauttamalla viimeistä pistettä uudelleen tai Enterillä. Backspace poistaa viimeisen pisteen.',
    station: 'Asema',
    rotation: (degrees: number) => `Kierto: ${degrees}°`,
    rotateLeft: 'Kierrä vasemmalle',
    rotateRight: 'Kierrä oikealle',
    openStation: 'Avaa asema',
    deleteFrame: 'Poista kehys',
    deleteLine: 'Poista viiva',
    lineTitle: 'Viiva',
    linePoints: (n: number) => `${n} ${n === 1 ? 'piste' : 'pistettä'}`,
    selectHint: 'Muuta kehystä tai viivaa napsauttamalla sitä.',
    empty:
      'Näkymä on tyhjä. Valitse asema kohdasta ”Kehys asemalle” ja piirrä sen kehys vetämällä pohjalla.',
    emptyOperate:
      'Näkymä on tyhjä. Siirry tilaan Muokkaa rataa ja piirrä siihen asemien kehykset.',
  },

  operate: {
    trainNumber: 'Junan numero tai nimi',
    setLabel: 'Näytä',
    clearLabel: 'Poista',
    feedbackMonitor: 'Vapaanaolon valvonta',
    feedbackShort: 'Ilmaisimet',
    noFeedbackSources:
      'Tälle radalle ei ole kytketty yhtään ilmaisinväylää (Muokkaa rataa → ei valintaa → Keskusyksikön asetukset).',
    feedbackSources: (list: string) => `Kuunnellaan: ${list}.`,
    input: 'Tulo',
    state: 'Tila',
    usedBy: 'Käytössä',
    notReported: 'Ei vielä ilmoitettu',
    notUsed: '—',
    areas: 'Automaatiotasot',
    areasShort: 'Tasot',
    lockView: 'Lukitse näkymä',
    lockViewHelp:
      'Kun päällä, hiiri ja kosketus eivät siirrä tai zoomaa kaaviota. Sovita näkymään toimii silti.',
    areasHelp:
      'Taso 1: vaihteet käännetään ja opastimet asetetaan yksitellen. Taso 2: lisäksi kulkutiet. Taso 3: lisäksi junakulunvalvonta (kulkutiet tarkistetaan ja niiden vaihteet lukitaan, veturilla varustetut junat pysäytetään ennen varattua raideosuutta tai Seis-opastetta). Taso 4: lisäksi automaattiset kulkutiet ja ajo. Tason vaihtaminen ei koskaan käännä vaihdetta eikä muuta opastetta.',
    stationDefault: 'koko asema',
    raiseLevel: (area: string, level: number) =>
      `Nostetaanko ${area} tasolle ${level}?`,
    raiseProblems: (routes: string) =>
      `Nämä kulkutiet kulkevat siellä varattujen raideosuuksien yli: ${routes}. Tasolla 3 niitä ei sallittaisi. Nosta taso silti (kulkutiet jäävät voimaan) tai pura ne ensin.`,
    raiseConfirm: 'Nosta silti',
    raiseBack: 'Takaisin',
    levelBadge: (level: number) => `Taso ${level}`,
  },

  modes: {
    operate: 'Ohjaa',
    edit: 'Muokkaa rataa',
    editing: 'MUOKKAUS',
    readOnly: 'Vain luku: auki toisessa Leverissä',
    passwordTitle: 'Muokkaussalasana',
    passwordPrompt: 'Anna muokkaussalasana, jos haluat muuttaa rataa.',
    wrongPassword: 'Väärä salasana.',
    unlock: 'Muokkaa',
    cancel: 'Peruuta',
  },

  editor: {
    tools: {
      select: 'Valitse',
      track: 'Raide',
      turnoutLeft: 'Vasenkätinen vaihde',
      turnoutRight: 'Oikeakätinen vaihde',
      wye: 'Tasapuolinen vaihde',
      threeWay: 'Kaksoisvaihde (kolmitie)',
      crossing: 'Raideristeys',
      singleSlip: 'Yksipuolinen risteysvaihde',
      doubleSlip: 'Kaksipuolinen risteysvaihde',
      signal: 'Opastin',
      bufferStop: 'Raidepuskin',
      virtualPoint: 'Kulkutiepiste',
      connector: 'Liikennepaikan raja',
      accessory: 'Irrotusraide / lisälaite',
      label: 'Teksti',
      platform: 'Laituri',
      screen: 'Laiturinäyttö',
    },
    toolHelp: {
      select:
        'Valitse napsauttamalla, lisää valintaan Shift+napsautuksella, siirrä vetämällä. Valitse alue vetämällä tyhjästä kohdasta.',
      track:
        'Aloita napsauttamalla, napsauta jokaisen kulman kohdalla ja lopeta napsauttamalla viimeistä pistettä uudelleen tai kaksoisnapsauttamalla.',
      place: 'Sijoita napsauttamalla. R kiertää ennen sijoittamista.',
    },
    undo: 'Kumoa',
    redo: 'Tee uudelleen',
    rotate: 'Kierrä (R)',
    delete: 'Poista',
    fit: 'Sovita näkymään',
    testMode: 'Testaa lähtöjä',
    testModeHelp:
      'Testitila: napsauta vaihdetta, opastinta tai lisälaitetta, niin sen asennot tai opasteet käydään läpi yksi kerrallaan. Komennot lähetetään radalle.',
    addView: 'Lisää asema',
    deleteView: 'Poista tämä asema',
    confirmDeleteView: (name: string) =>
      `Poistetaanko asema ”${name}” ja kaikki siihen piirretty?`,
    replaceTitle: 'Korvaa kohde',
    confirmReplace: (what: string) =>
      `Korvataanko ${what}? Sen nimi, osoitteet ja asetukset poistetaan. Kumoa (Ctrl+Z) tuo ne takaisin.`,
    replace: 'Korvaa',
    newViewName: 'Uusi asema',
    hints: {
      notOnTrack: 'Sijoita tämä raiteelle.',
      notAtTrackEnd: 'Sijoita tämä raiteen päähän.',
      notStraight: 'Raide voi kulkea vain suoraan tai 45°:n kulmassa.',
    },
    problems: 'Ongelmat',
    addresses: 'Osoitteet',
    showNotes: 'Näytä huomautukset',
    noProblems: 'Ongelmia ei löytynyt.',
    unsaved: 'Tallennetaan…',
    saved: 'Tallennettu',
    notSavedYet: 'Ei vielä tallennettu',
    changeNotSaved:
      'Muutosta ei voitu tehdä: se olisi vahingoittanut rataa. Mitään ei muutettu. (Lisätietoja kehittäjäkonsolissa.)',
    changeReadOnly:
      'Muutosta ei tallennettu: rata on auki vain luettavana (sitä muokataan muualla).',
    migrated: (version: number) => `Päivitetty muodosta ${version}`,
  },

  colorPicker: {
    none: 'Ei mitään',
    area: 'Kylläisyys ja kirkkaus',
    areaValue: (saturation: number, brightness: number) =>
      `Kylläisyys ${saturation} %, kirkkaus ${brightness} %`,
    hue: 'Sävy',
    hex: 'Hex',
    presets: 'Värit',
  },
  properties: {
    screenDisplay: 'Näyttö',
    screenTrack: 'Raiteen vieressä',
    screenNone: '(ei mitään)',
    screenHelp:
      'Merkin napsauttaminen käyttötilassa avaa näytön viestipaneelin. Sen raiteen yli kulkevat kulkutiet voivat näyttää tyhjän viestin (näytön purkusääntö).',
    title: 'Ominaisuudet',
    nothingSelected: 'Ei valintaa.',
    selectedCount: (count: number) =>
      `${count} ${count === 1 ? 'kohde' : 'kohdetta'} valittu`,
    name: 'Nimi',
    area: 'Automaatioalue',
    areas: 'Automaatioalueet',
    areasHelp:
      'Jokainen asema on yksi alue. Lisää alueita aseman osille tai asemien väliselle linjalle ja valitse alue kohteen ominaisuuksista (tai usealle valitulle kohteelle kerralla).',
    areaName: 'Alueen nimi',
    areaLevel: 'Taso',
    addArea: 'Lisää alue',
    removeArea: 'Poista alue',
    newAreaName: 'Uusi alue',
    mixedAreas: 'Eri alueita',
    areaDefault: (name: string, level: number) =>
      `Aseman oletus (${name}, taso ${level})`,
    level: (level: number) => `Taso ${level}`,
    type: 'Tyyppi',
    rotate: 'Kierrä',
    reverse: 'Käännä suunta',
    side: 'Raiteen puoli',
    sideLeft: 'Vasen',
    sideRight: 'Oikea',
    control: 'Kytkentä',
    controlManual: 'Keskittämätön (asetetaan paikallisesti käsin)',
    controlDcc: 'DCC-lisälaiteosoitteet',
    controlExtended: 'Laajennettu lisälaite (laiteohjelmisto 1.40+)',
    address: (index: number) =>
      index === 0 ? 'Osoite' : `Osoite ${index + 1}`,
    addressCount: 'Osoitteiden määrä',
    decoder: (dccAddress: number, port: number) =>
      `Dekooderi ${dccAddress}, portti ${port + 1}`,
    invert: 'Vaihda lähdöt 1 ja 2 keskenään',
    pulse: 'Pulssin pituus (ms)',
    pulseDefault: (ms: number) => `Radan oletus (${ms} ms)`,
    outputMap: 'Lähdöt asennoittain',
    outputMapReset: 'Käytä oletuksia',
    output: (n: number) => `Lähtö ${n}`,
    extendedAddress: 'Laajennettu osoite',
    extendedValue: 'Arvo',
    test: 'Testaa',
    testHint: 'Lähettää komennon radalle.',
    positionFeedback: 'Asennon takaisinilmaisu (valinnainen)',
    signalType: 'Opastintyyppi',
    distantFor: 'Esiopastin pääopastimelle',
    none: 'Ei mitään',
    block: 'Raideosuus',
    newBlock: 'Uusi raideosuus',
    blockName: 'Raideosuuden nimi',
    feedbackInputs: 'Ilmaisimen tulot',
    addInput: 'Lisää tulo',
    removeInput: 'Poista',
    releaseDelay: 'Vapautumisviive (ms)',
    source: 'Lähde',
    module: 'Moduuli',
    input: 'Tulo',
    port: 'Portti',
    feedbackAddress: 'Osoite',
    role: 'Laji',
    roles: {
      uncoupler: 'Irrotusraide',
      light: 'Valo',
      other: 'Muu',
    } as Record<string, string>,
    buttonType: 'Painike',
    momentary: 'Hetkellinen (pulssi)',
    toggle: 'Päälle / pois',
    text: 'Teksti',
    size: 'Koko',
    sizes: {small: 'Pieni', normal: 'Normaali', large: 'Suuri'} as Record<
      string,
      string
    >,
    textColor: 'Tekstin väri',
    textColorDefault: 'Normaali',
    textColorPresets: {
      red: 'Punainen',
      orange: 'Oranssi',
      yellow: 'Keltainen',
      green: 'Vihreä',
      blue: 'Sininen',
      violet: 'Violetti',
      grey: 'Harmaa',
    } as Record<string, string>,
    width: 'Leveys',
    height: 'Korkeus',
    stationName: 'Aseman nimi',
    layoutName: 'Radan nimi',
    project: 'Rata',
    station: 'Asema',
    defaultLevel: 'Oletusautomaatiotaso',
    editPassword: 'Muokkaussalasana',
    setPassword: 'Aseta salasana',
    changePassword: 'Vaihda salasana',
    removePassword: 'Poista salasana',
    passwordSet: 'Muokkaussalasana on asetettu.',
    passwordNotSet: 'Ei muokkaussalasanaa.',
    newPassword: 'Uusi salasana',
    centralUnit: 'Keskusyksikön asetukset',
    centralUnitHelp:
      'Asetukset, jotka voivat vaihdella keskusyksiköstä toiseen (z21, Z21, DR5000). Muuta näitä, jos vaihteet kääntyvät väärin päin tai eivät lainkaan.',
    addressOffset: 'Osoitteen siirtymä',
    addressOffsetHelp: '0 = numerot kuten Rocon sovelluksessa.',
    straightOutput: 'Lähtö asennolle ”suora”',
    gap: 'Tauko lisälaitekomentojen välillä (ms)',
    commandMode: 'Vaihdekomennot',
    commandModePulse: 'Lever ajastaa jokaisen pulssin (toimii kaikkialla)',
    commandModeQueued: 'Keskusyksikön jonossa (laiteohjelmisto 1.24+)',
    confirmation: 'Vaihteen asento vahvistettu',
    confirmationReport: 'Vain kun keskusyksikkö ilmoittaa sen',
    confirmationAssume: 'Myös aikakatkaisun jälkeen ilman ilmoitusta',
    confirmTimeout: 'Aikakatkaisu (ms)',
    positionRefresh: 'Kysy vaihteiden asentoja (s välein)',
    positionRefreshHelp:
      '0 = pois. Keskusyksiköille, jotka eivät ilmoita muiden ohjelmien kääntämiä vaihteita (DR5000: WinDigipet USB:n kautta). Lever kysyy silloin näytöllä olevan aseman vaihteiden asennot näin usein ja heti, kun teet jotain.',
    statusRefresh: 'Kysy keskusyksikön tilaa (s välein)',
    statusRefreshHelp:
      '0 = vain 25 s välein. Näyttää muiden laitteiden aiheuttaman hätäpysäytyksen, ajovirran katkaisun ja oikosulun heti keskusyksiköissä, jotka eivät ilmoita niistä itse (DR5000), ja huomaa yhteyskatkon nopeammin.',
    feedbackSources: 'Käytetyt ilmaisinväylät',
    blockReleaseDelay: 'Raideosuuden vapautumisviiveen oletus (ms)',
    blocksClearAhead: 'Vapaita raideosuuksia edessä (taso 3)',
    blocksClearAheadHelp:
      'Veturilla varustettu juna pysäytetään, kun sen edessä on vapaana vähemmän raideosuuksia kuin tämä. 0: juna saa ajaa varatulle raideosuudelle, ja se pysäytetään siellä.',
    clearAhead: 'Vapaita raideosuuksia edessä',
    autoSignals: 'Aseta opastimet kulkuteiden varrella automaattisesti',
    pairedWith: 'Johtaa kohteeseen',
    notPaired: 'Ei linkitetty (viivaa ei piirretty)',
    unnamedExitAt: (arrow: string, x: number, y: number) =>
      `raja ${arrow} kohdassa ${x}, ${y}`,
    linkedElsewhere: 'linkitetty muualle',
    pairingHelp:
      'Linkitä tämä raja viivan toisessa päässä olevaan rajaan, toisella asemalla tai tällä samalla. Kulkutiet jatkuvat silloin sen läpi, ja ohjaustilassa rajan napsauttaminen avaa toisen pään.',
    restoreTurnouts: 'Palauta vaihteiden asennot käynnistettäessä',
    restoreTurnoutsHelp:
      'Kun Lever avaa tämän radan, se kääntää jokaisen keskitetyn vaihteen viimeksi vahvistettuun asentoon, yksi kerrallaan. Tiedossa ovat vain asennot, jotka tämä kone on nähnyt.',
  },

  validation: {
    severity: {error: 'Virhe', warning: 'Varoitus', info: 'Huomautus'},
    invalidTrackAngle: () => 'Raiteessa on mutka, joka ei ole 45° eikä 90°.',
    signalNotOnTrack: () => 'Opastin ei ole raiteella.',
    signalFacingAcrossTrack: () => 'Opastin ei osoita raiteensa suuntaan.',
    unknownSignalType: () => 'Opastintyyppi puuttuu.',
    duplicateAddress: (p: Record<string, string | number>) =>
      `Osoitetta ${p['address']} käyttää useampi kuin yksi kohde.`,
    missingAddress: (p: Record<string, string | number>) =>
      `Osoitteita tarvitaan ${p['required']}, annettu ${p['count']}.`,
    addressOutOfRange: () =>
      'Osoite on sallitun alueen ulkopuolella (tarkista osoitteen siirtymä).',
    openTrackEnd: () =>
      'Avoin raiteen pää (lisää raidepuskin, liikennepaikan raja tai lisää raidetta).',
    junctionWithoutTurnout: () => 'Raiteet kohtaavat ilman vaihdetta.',
    trackThroughTurnout: () => 'Raide kulkee vaihteen keskeltä.',
    overlappingTrack: () => 'Kaksi raidetta on päällekkäin.',
    endMarkerNotAtTrackEnd: () =>
      'Raidepuskin tai liikennepaikan raja ei ole raiteen päässä.',
    feedbackInputConflict: (p: Record<string, string | number>) =>
      `Ilmaisimen tuloa ${p['input']} käyttää useampi kuin yksi raideosuus.`,
    invalidDistantSignal: () =>
      'Esiopastimen asetus ei vastaa mitään pääopastinta.',
    manualTurnout: () => 'Vaihde on keskittämätön (käännetään käsin).',
    trackWithoutFeedback: (p: Record<string, string | number>) =>
      `${p['count']} ${p['count'] === 1 ? 'raidepala' : 'raidepalaa'} ilman vapaanaolon valvontaa.`,
    unpairedConnector: () =>
      'Liikennepaikan rajaa ei ole linkitetty toiseen asemaan.',
    brokenConnectorPair: () =>
      'Liikennepaikan raja on linkitetty rajaan, joka on poistettu tai linkitetty muualle. Valitse sen pari uudelleen.',
    tracksCrossWithoutConnection: () =>
      'Raiteet risteävät ilman yhteyttä (ylikulku).',
    screenMarkerWithoutScreen: () =>
      'Laiturinäytön merkillä ei ole näyttöä: valitse sen näyttö.',
    screenMarkerWithoutTrack: () =>
      'Laiturinäytön merkillä ei ole raidetta: kulkutien purkusääntö ei voi käyttää sitä.',
  },

  addressTable: {
    station: 'Asema',
    name: 'Nimi',
    kind: 'Laji',
    address: 'Osoite',
    decoder: 'Dekooderi / portti',
    detail: 'Lisätieto',
    conflict: 'Käytössä kahdesti',
    allStations: 'Kaikki asemat',
    allKinds: 'Kaikki lajit',
    search: 'Hae',
    empty: 'Osoitteita ei ole vielä käytetty.',
    types: {
      accessory: 'Lisälaite',
      extended: 'Laajennettu',
      feedback: 'Ilmaisin',
    },
  },

  kinds: {
    track: 'Raide',
    turnout: 'Vaihde',
    signal: 'Opastin',
    bufferStop: 'Raidepuskin',
    virtualPoint: 'Kulkutiepiste',
    connector: 'Liikennepaikan raja',
    accessory: 'Lisälaite',
    label: 'Teksti',
    platform: 'Laituri',
    screen: 'Laiturinäyttö',
    block: 'Raideosuus',
  } as Record<string, string>,

  turnoutTypes: {
    left: 'Vasenkätinen vaihde',
    right: 'Oikeakätinen vaihde',
    wye: 'Tasapuolinen vaihde',
    threeWay: 'Kaksoisvaihde (kolmitie)',
    crossing: 'Raideristeys',
    singleSlip: 'Yksipuolinen risteysvaihde',
    doubleSlip: 'Kaksipuolinen risteysvaihde',
  } as Record<string, string>,

  positions: {
    straight: 'Suora',
    diverging: 'Poikkeava',
    left: 'Vasen',
    right: 'Oikea',
  } as Record<string, string>,

  test: {
    sent: 'lähetetty',
    manual: 'keskittämätön: aseta käsin',
    on: 'päällä',
    off: 'pois',
    incomplete: {
      missingAddress: 'osoitetta ei ole asetettu',
      addressOutOfRange:
        'osoite sallitun alueen ulkopuolella (tarkista osoitteen siirtymä)',
      unknownPosition: 'tuntematon opastintyyppi tai asento',
      noOutputs: 'tälle asennolle ei ole asetettu lähtöjä',
      noExtendedValue: 'laajennetun lisälaitteen arvoa ei ole asetettu',
    },
  },

  signalTypes: {
    main2: 'Pääopastin, 2 opastetta',
    main3: 'Pääopastin, 3 opastetta',
    distant: 'Esiopastin',
    shunting: 'Raideopastin',
    aspects: {
      stop: 'Seis',
      proceed: 'Aja',
      reduced: 'Aja 35',
      expectStop: 'Odota seis',
      expectProceed: 'Odota aja',
      shuntStop: 'Seis',
      shuntAllowed: 'Ajo sallittu',
    },
  },

  notices: {
    extAccessoryUnsupported: () =>
      'Keskusyksikön laiteohjelmisto on liian vanha laajennetuille lisälaitteille (vaatii version 1.40). Mitään ei lähetetty.',
    refused: (name: string, reason?: string) =>
      reason === 'signalNeedsRoute'
        ? `${name}: tasolla 2 opastimet asetetaan vain kulkuteiden mukana. Napsauta sitä ja valitse ”Kulkutie alkaa tästä”.`
        : reason === 'turnoutLocked'
          ? `${name}: lukittu asetettuun kulkutiehen (taso 3). Pura kulkutie ensin.`
          : `${name}: ei mahdollista tällä automaatiotasolla.`,
    incomplete: (name: string, reason: string) =>
      `${name}: ${(fi.test.incomplete as Record<string, string>)[reason] ?? reason}. Mitään ei lähetetty.`,
    failed: (name: string) =>
      `${name}: keskusyksikkö ei vahvistanut muutosta, ei myöskään toisella yrityksellä. Tarkista vaihde tai opastin.`,
    labelNeedsFeedback: (name: string) =>
      `${name}: junan numeron voi näyttää vain raiteella, jolla on vapaanaolon valvonta.`,
    routeRefused: (reason: string) =>
      ({
        noRoute: 'Näiden kohtien välillä ei ole kulkutietä.',
        changed:
          'Rata on muuttunut kulkutien näyttämisen jälkeen. Valitse kulkutie uudelleen.',
        needsLevel2:
          'Kulkutiet alkavat tason 2 alueelta. Vaihda alueen taso kohdassa Tasot.',
        levelNotAvailable:
          'Kulkutie kulkee alueen kautta, jonka taso ei ole vielä käytettävissä.',
        crossing:
          'Kulkutie risteää toisen kulkutien kanssa. Näytä se uudelleen ja vahvista risteäminen.',
        occupied:
          'Kulkutietä ei asetettu: sen raideosuus on varattu (taso 3). Näytä se uudelleen asettaaksesi sen silti.',
        conflict:
          'Kulkutietä ei asetettu: toinen kulkutie käyttää sen raiteita (taso 3). Pura se kulkutie ensin.',
      })[reason] ?? 'Kulkutietä ei voitu asettaa.',
    trainHeld: (train: string, reason: string) =>
      `${train} pysäytetään: ${fi.trains.holds[reason] ?? reason}.`,
    trainLost: (train: string) =>
      `${train}: sen raideosuus vapautui eikä se ajanut seuraavalle raideosuudelle. Junanumero poistettiin.`,
    trainUnclear: (block: string) =>
      `${block}: varattu, mutta Lever ei tiedä mikä juna siellä on. Anna sille junanumero.`,
    trainArrived: (train: string, block: string) =>
      `${train} on saapunut raideosuudelle ${block}.`,
    automationPaused:
      'Automaatio keskeytetty: automaattiset junat jarrutetaan seis. Jatka sitä liikennepalkista.',
    routeSet: (manual: string[]) =>
      manual.length > 0
        ? `Kulkutie asetettu. Käännä käsin: ${manual.join(', ')}.`
        : 'Kulkutie asetettu.',
    routeFailed: (turnout: string) =>
      `Kulkutietä ei asetettu: ${turnout} ei kääntynyt. Tarkista se ja pura kulkutie tai yritä uudelleen.`,
    routeReleasedMoved: (turnout: string) =>
      `Kulkutie purettiin: ${turnout} kääntyi. Sen opastimet palautettiin Seis-opasteelle.`,
    routeCancelled: (from: string, to: string) =>
      `Kulkutie ${from} → ${to} purettiin: uusi kulkutie on ristiriidassa sen kanssa. Sen opastimet palautettiin Seis-opasteelle.`,
    routeUndone: (skipped: string[], manualBack: string[]) =>
      [
        'Viimeisin kulkutie kumottu.',
        skipped.length > 0
          ? `Jätettiin ennalleen (käännetty sen jälkeen): ${skipped.join(', ')}.`
          : '',
        manualBack.length > 0
          ? `Käännä takaisin käsin: ${manualBack.join(', ')}.`
          : '',
      ]
        .filter(Boolean)
        .join(' '),
    screenRefused: (reason: string) =>
      ({
        notConnected:
          'Näyttö: yhteyttä keskusyksikköön ei ole. Mitään ei lähetetty.',
        trackPower:
          'Näyttö: ajovirta on pois päältä (tai STOP päällä). Mitään ei lähetetty.',
        unknownDisplay: 'Näyttö: tätä näyttöä ei ole projektissa.',
        noControlAddress:
          'Näyttö: ohjausosoitetta ei ole vielä. Aseta se osoiteoppaalla.',
        unsafeAddress:
          'Näyttö: jokin näytön osoitteista on veturin tai toisen näytön. Mitään ei lähetetty; korjaa se näytön muokkaimessa.',
        menuOpen:
          'Näyttö: sen valikot ovat käytössä (näytön kauko-ohjain on auki). Sulje kauko-ohjain ensin.',
      })[reason] ?? `Näyttö: mitään ei lähetetty (${reason}).`,
    screenHalted: (reason: string) =>
      `Näytön komennot pysäytettiin: ${
        {
          emergencyStop: 'STOP',
          powerOff: 'ajovirta katkaistiin',
          shortCircuit: 'oikosulku',
          connectionLost: 'yhteys keskusyksikköön katkesi',
        }[reason] ?? reason
      }. Enempää ei lähetetty. Näyttö, jonka valikko oli auki, voi jäädä valikkoonsa.`,
    screenOtherClient: (address: string) =>
      `Toinen ohjain muutti näytön osoitetta ${address}. Se voi sotkea näytön, kun sen valikot ovat käytössä.`,
    screenAddressBusy: (address: string) =>
      `Toinen ohjain ajaa näytön osoitetta ${address} (nopeus yli 0).`,
    screenPowerRestored:
      'Ajovirta on taas päällä näytön palautuksen jälkeen. Tarkista näyttö.',
    screenPowerCycleCancelled:
      'Näytön palautus peruttiin: ajovirtaa käytettiin käsin.',
    dismiss: 'Sulje',
  },

  // Raw keypad for platform displays (Smart Screens): any function on any
  // loco address, for measuring the screen at the layout.
  screenKeypad: {
    title: 'Näytön näppäimistö',
    short: 'Näytön näppäimet',
    intro:
      'Lähettää veturin toimintonäppäimiä mihin tahansa osoitteeseen yksi kerrallaan alla olevalla tauolla. Käytä tiedoston docs/smart-screen-measurements.md kanssa. Mitään ei tarkisteta näytöltä: Lever ei näe, mitä näyttö näyttää.',
    address: 'Veturin osoite',
    gap: 'Tauko komentojen välillä (ms)',
    mode: 'Näppäin lähettää',
    modes: {
      press: 'Painallus (päälle, sitten pois)',
      on: 'Päälle',
      off: 'Pois',
      toggle: 'Vaihto',
    },
    functionKey: (index: number) => `F${index}`,
    lastSent: (state: string) => `viimeksi lähetetty: ${state}`,
    notSent: 'ei vielä lähetetty',
    forward: 'Suunta eteen',
    backward: 'Suunta taakse',
    directionHint:
      'Nopeus 0 valittuun suuntaan (viesti A tai B ohjausosoitteessa).',
    locoAddress: (name: string) =>
      `Varoitus: tämä on tämän radan veturin ${name} osoite. Näppäin vaihtaa myös sen veturin toimintoja.`,
    invalidAddress: 'Anna osoite väliltä 1–9999.',
    invalidGap: 'Anna tauko väliltä 50–5000 ms.',
    queueIdle: 'Mitään ei odota.',
    queueBusy: (sent: number, steps: number, pending: number) =>
      `Lähetetään: komento ${sent}/${steps}` +
      (pending > 0 ? `, ${pending} odottaa` : ''),
    paused: {
      operator: 'Tauolla.',
      interrupted:
        'Tauolla: keskusyksikkö lakkasi hetkeksi vastaamasta. Jatka, kun yhteys toimii.',
    },
    lastHalt: (reason: string, time: string) =>
      `Pysäytetty klo ${time}: ${
        {
          emergencyStop: 'STOP',
          powerOff: 'ajovirta katkaistiin',
          shortCircuit: 'oikosulku',
          connectionLost: 'yhteys katkesi',
          aborted: 'käyttäjä pysäytti',
        }[reason] ?? reason
      }.`,
    pause: 'Tauko',
    resume: 'Jatka',
    abort: 'Lopeta lähetys',
    logHeading: 'Lähetetyt',
    logEmpty: 'Mitään ei ole lähetetty.',
    clearLog: 'Tyhjennä',
    sentFunction: (address: number, index: number, state: string) =>
      `${address}: F${index} ${state}`,
    sentDirection: (address: number, forward: boolean) =>
      `${address}: suunta ${forward ? 'eteen' : 'taakse'}`,
    states: {on: 'päälle', off: 'pois', toggle: 'vaihto'},
  },
  // Platform displays (Smart Screens): the Screens drawer, message panel and
  // screen editor. Open loop: Lever never knows what a screen shows.
  screens: {
    title: 'Laiturinäytöt',
    short: 'Näytöt',
    help: 'Train-Tech Smart Screen -näytöt, joita ohjataan veturin toimintokomennoilla. Lever ei näe, mitä näytössä on: se tietää vain, mitä se viimeksi lähetti.',
    empty: 'Ei vielä näyttöjä.',
    add: 'Lisää näyttö',
    newName: 'Laiturinäyttö',
    select: 'Näyttö',
    remote: 'Näytön kauko-ohjain…',
    wizard: 'Osoiteopas…',
    missing: 'Tätä näyttöä ei enää ole projektissa.',
    lastSent: (slot: string, time: string, byRule: boolean) =>
      `Viimeksi lähetetty: viesti ${slot} klo ${time}${byRule ? ' (kulkutien purkusääntö)' : ''}. Mitä näytössä on, ei tiedetä.`,
    lastSentNone:
      'Viimeksi lähetetty: ei mitään Leverin käynnistyksen jälkeen. Mitä näytössä on, ei tiedetä.',
    lastSentShort: 'viimeksi lähetetty',
    noControl:
      'Ohjausosoitetta ei ole vielä: aja osoiteopas ennen viestien näyttämistä.',
    sessionOpen:
      'Näytön kauko-ohjain tai osoiteopas on auki: viestit odottavat, kunnes se suljetaan.',
    otherChange: (time: string) =>
      `Toinen ohjain muutti tämän näytön osoitteita klo ${time}.`,
    unknownSlots: (slots: string[]) =>
      `Sisältö tuntematon: ${slots.join(', ')} (syöttö keskeytyi). Syötä ${slots.length === 1 ? 'se' : 'ne'} uudelleen kauko-ohjaimella.`,
    emptyMessage: 'J – tyhjä',
    showSlot: (slot: string) => `Näytä ${slot}`,
    blank: '(tyhjä)',
    openWindow: 'Avaa uuteen ikkunaan',
    status: {
      never: 'Ei syötetty Leverillä',
      entered: (date: string) => `Syötetty ${date}`,
      changed: (date: string) =>
        `Muutettu Leverissä syötön jälkeen (${date}): syötä uudelleen`,
      unknown: (date: string) => `Tuntematon ${date} alkaen`,
    },
    previewLabel: (top: string, bottom: string, clock: boolean) =>
      `Esikatselu. Ylärivi: ${top || 'tyhjä'}${clock ? ', kellon kanssa' : ''}. Alarivi: ${bottom || 'tyhjä'}.`,
    settingsTitle: 'Näytön asetukset',
    name: 'Nimi',
    addresses: 'Osoitteet',
    programAddress: 'Ohjelmointiosoite',
    clockAddress: 'Kello-osoite',
    controlAddress: 'Ohjausosoite',
    notSet: 'ei asetettu',
    addressHelp:
      'Vaihda osoitteet osoiteoppaalla: se vaihtaa ne myös näyttöön.',
    severity: {error: 'Virhe', warning: 'Varoitus', info: 'Huom.'},
    addressIssue: (issue: {
      code: string;
      address?: number;
      role?: string;
    }): string =>
      ({
        locoAddress: `osoite ${issue.address} on veturilistan veturin. Lever ei lähetä tälle näytölle.`,
        sameAddressTwice: `tämä näyttö käyttää osoitetta ${issue.address} kahdesti.`,
        sharedWithDisplay: `osoite ${issue.address} on toisen näytön.`,
        outsideReserved: `osoite ${issue.address} on varatun alueen ulkopuolella.`,
        factoryAddress: `osoite ${issue.address} on tehdasasetus: ei vielä siirretty.`,
        controlNotSet: 'ohjausosoitetta ei ole vielä.',
      })[issue.code] ?? issue.code,
    pacing: 'Tauko komentojen välillä (ms)',
    pacingHelp: (min: number, verified: boolean) =>
      verified
        ? `Vähintään ${min} ms tällä keskusyksiköllä.`
        : `Lyhintä luotettavaa taukoa ei ole vielä mitattu (arvio: ${min} ms).`,
    clockTitle: 'Kello',
    clockOnConnect: 'Aseta kello tämän tietokoneen ajasta automaattisesti',
    clockResync:
      'Aseta uudelleen … minuutin välein (0 = vain kun virta kytkeytyy)',
    clockSet: (time: string) => `Kello asetettu viimeksi klo ${time}.`,
    clockNotSet: 'Kelloa ei ole asetettu Leverin käynnistyksen jälkeen.',
    clockNow: 'Aseta kello nyt',
    releaseTitle: 'Kulkutien purkusääntö',
    releaseRule:
      'Näytä J (tyhjä), kun tämän näytön ohi kulkeva kulkutie päättyy',
    releaseRuleHelp:
      'Kun kulkutie puretaan (käsin tai automaattiajossa), perutaan tai purkautuu vaihteen kääntyessä, ja se kulki tämän näytön merkin raiteen yli. Ei silloin, kun näytön kauko-ohjain on auki.',
    markers: (count: number) =>
      count === 0
        ? 'Tällä näytöllä ei ole merkkiä millään asemalla: sijoita se raiteensa viereen (aseman muokkain, Laiturinäyttö-työkalu).'
        : `Merkkejä asemilla: ${count}`,
    profile: (name: string, version: number) =>
      `Näyttöprofiili: ${name}, versio ${version}`,
    unverified: (names: string[]) =>
      `Ei vielä mitattu näytöstä: ${names.join(', ')}.`,
    remove: 'Poista näyttö',
    messagesTitle: 'Viestit',
    messagesHelp:
      'Tekstit, jotka syötät näyttöön kauko-ohjaimella. Lever tarkistaa ne näytön merkkejä ja leveyksiä vasten.',
    top: 'Ylärivi',
    bottom: 'Alarivi',
    clock: 'Kello ylärivin oikeassa reunassa',
    chars: (count: number, max: number, unverified: boolean) =>
      `${count} / ${max}${unverified ? ' (leveyttä ei vielä mitattu)' : ''}`,
    unsupported: (char: string, count: number, line: string) =>
      `Näyttö ei voi näyttää merkkiä ”${char}” (${line}: ${count}×).`,
    substitute: (substitute: string) =>
      `Korvaa merkillä ”${substitute === ' ' ? 'välilyönti' : substitute}”`,
    noSubstitute: 'Ei korvaajaa: muuta tekstiä.',
    tooLong: (line: string, length: number, max: number) =>
      `${line[0]?.toUpperCase() ?? ''}${line.slice(1)}: ${length} merkkiä; enintään ${max}.`,
    lowerCaseUnverified: 'Pieniä kirjaimia ei ole vielä mitattu näytöstä.',
    lines: {top: 'ylärivi', bottom: 'alarivi'},
    hasProblems: 'tarkista teksti',
    jLocked: 'J on tyhjä viesti: aina tyhjä, ilman kelloa.',
  },

  // The guided screen remote: the screen's menu keys as named buttons.
  screenRemote: {
    title: (name: string) => `Näytön kauko-ohjain – ${name}`,
    intro:
      'Katso näyttöä painaessasi. Jokainen painike lähettää yhden näppäimen. Jos näyttö ei reagoinut (komento voi kadota), paina uudelleen.',
    address: (address: number) => `Ohjelmointiosoite ${address}`,
    slot: 'Syötettävä viesti',
    slotJ: 'J (tyhjä)',
    steps: (slot: string, nextPresses: number, empty: boolean): string[] => [
      'Paina Avaa valikko ja sitten Muokkaa viestiä.',
      nextPresses === 0
        ? 'Valikko alkaa A:sta: Seuraava paikka -painallusta ei tarvita.'
        : `Paina Seuraava paikka, kunnes näytössä on ${slot} (${nextPresses}× A:sta).`,
      'Paina Avaa paikka.',
      'Paina Tyhjennä viesti, ettei vanhaa jää.',
      empty
        ? 'Jätä tyhjäksi. Jos kello näkyy, paina Kello päälle/pois kerran.'
        : 'Syötä teksti: Merkki ylös/alas kuhunkin merkkiin, Kursori oikealle seuraavaan. Kello päälle/pois, jos viestissä on kello.',
      'Paina Tallenna ja lopeta. Tarkista näyttö ja merkitse viesti alla.',
    ],
    groups: {
      menu: 'Valikko',
      slots: 'Viestin valinta',
      editor: 'Tekstin muokkaus',
      controls: 'Ohjausasetukset',
      settings: 'Asetukset',
      address: 'Osoitteen syöttö',
    },
    actions: {
      openMenu: 'Avaa valikko',
      editMessage: 'Muokkaa viestiä',
      editControls: 'Ohjausasetukset',
      slotPrevious: 'Edellinen paikka',
      slotNext: 'Seuraava paikka',
      slotOpen: 'Avaa paikka',
      cursorLeft: 'Kursori vasemmalle',
      cursorRight: 'Kursori oikealle',
      charDown: 'Merkki alas',
      charUp: 'Merkki ylös',
      toggleCase: 'Vaihda kirjainkoko',
      duplicate: 'Monista',
      delete: 'Poista',
      erase: 'Tyhjennä viesti',
      clock: 'Kello päälle/pois',
      save: 'Tallenna ja lopeta',
      controlsLoco: 'Veturi (ohjausosoite)',
      controlsSettings: 'Asetukset',
      settingsClockAddress: 'Kello-osoite',
      settingsProgramAddress: 'Ohjelmointiosoite',
      digitUp: 'Vaihda numero',
      nextDigit: 'Seuraava numero',
      digitSave: 'Tallenna osoite',
    },
    key: (index: number) => `F${index}`,
    top: 'Ylärivi',
    bottom: 'Alarivi',
    emptyLine: '(tyhjä)',
    positionBack: 'Kohta taaksepäin',
    positionForward: 'Kohta eteenpäin',
    position: (position: number, total: number) =>
      `Kohta ${position} / ${total}`,
    positionHelp:
      'Kohta seuraa Kursori vasemmalle/oikealle -painikkeita. Se on vain paikkasi tekstissä: jos näyttö näyttää muuta, seuraa näyttöä ja siirrä kohtaa nuolilla.',
    toBottom: 'Ylärivin loppu: Kursori oikealle siirtyy alariville.',
    endOfText: 'Tekstin loppu.',
    space: 'välilyönti',
    hintStart: (char: string, start: string, count: number, key: string) =>
      `”${char}”: uudesta kohdasta (${start}) ${count}× ${key}.`,
    hintCase: 'Sitten Vaihda kirjainkoko.',
    hintDuplicate: (count: number, key: string) =>
      `Tai Monista edellinen merkki ja sitten ${count}× ${key}.`,
    lastOfTop: 'Tämä on ylärivin viimeinen merkki.',
    hintNone: 'Näyttö ei voi näyttää tätä merkkiä: muuta tekstiä.',
    hintUnverified:
      'Mistä merkistä uusi kohta alkaa, ei ole vielä mitattu: tarkista näytöstä.',
    textErrors:
      'Viestissä on merkkejä, joita näyttö ei voi näyttää, tai liian pitkä rivi (katso näytön muokkain).',
    markEntered: 'Tallennettu – merkitse syötetyksi',
    markUnknown: 'En ole varma – merkitse tuntemattomaksi',
    recoveryTitle: 'Jäikö näyttö valikkoonsa?',
    recoveryText:
      'Näyttö poistuu valikostaan tallentamatta, kun se on ilman virtaa noin 5 sekuntia. Se tarkoittaa ajovirran katkaisemista koko radalta.',
    powerCycle: (seconds: number) =>
      `Ajovirta pois ${seconds} s ja takaisin päälle…`,
    powerCycleConfirm: (seconds: number) =>
      `Katkaistaanko ajovirta koko radalta ${seconds} sekunniksi ja kytketään sitten takaisin? Kaikki junat pysähtyvät.`,
    powerCycleYes: (seconds: number) => `Katkaise ${seconds} s`,
    powerCycleRunning: (seconds: number) =>
      `Ajovirta palaa ${seconds} s kuluttua. STOP tai virtapainike peruu sen.`,
    cancel: 'Peruuta',
    close: 'Sulje',
  },

  // The address wizard: moves a screen's addresses into the reserved range.
  addressWizard: {
    title: (name: string) => `Osoiteopas – ${name}`,
    intro:
      'Siirtää näytön varatun alueen osoitteisiin yksi kerrallaan: ohjausosoite, kello-osoite ja lopuksi ohjelmointiosoite. Syötät kunkin näytön valikkoon, kokeilet sitä, ja vasta sitten projekti muuttuu.',
    done: 'Kaikki vaiheet tehty. Jos näyttö on yhä valikossaan, katkaise ajovirta 5 sekunniksi alla.',
    close: 'Sulje',
    stepOf: (step: number, total: number) => `Vaihe ${step} / ${total}`,
    roles: {
      control: 'Ohjausosoite',
      clock: 'Kello-osoite',
      program: 'Ohjelmointiosoite',
    },
    current: (address: number | undefined) =>
      `Nyt: ${address === undefined ? 'ei asetettu' : address}`,
    programAddress: (address: number) =>
      `valikkonäppäimet menevät osoitteeseen ${address}`,
    target: 'Uusi osoite',
    invalid: 'Anna osoite väliltä 1–9999.',
    refusals: {
      locoAddress: 'Veturilistan veturi käyttää tätä osoitetta.',
      outsideReserved: 'Osoite on varatun alueen ulkopuolella.',
      sharedWithDisplay: 'Toinen näyttö käyttää tätä osoitetta.',
      sameAddressTwice: 'Tämä näyttö käyttää jo tätä osoitetta.',
    },
    path: (keys: string[]) => `Paina ${keys.join(', sitten ')}.`,
    enterDigits: (digits: string) =>
      `Syötä ${digits}: Vaihda numero, kunnes näytössä on oikea numero, sitten Seuraava numero; viimeisen jälkeen Tallenna osoite.`,
    entryUnknown:
      'Mitä syöttö näyttää ensin, ei ole vielä mitattu: seuraa näyttöä.',
    tryStep: {
      control: 'Kokeile: Lever näyttää viestin A uudella osoitteella.',
      clock: 'Kokeile: Lever asettaa kellon uudella osoitteella.',
      program: 'Kokeile: Lever avaa valikon uudella osoitteella.',
    },
    tryButton: {
      control: 'Näytä A uudella osoitteella',
      clock: 'Aseta kello uudella osoitteella',
      program: 'Avaa valikko uudella osoitteella',
    },
    confirm: {
      control: 'Näytössä näkyi A – käytä tätä osoitetta',
      clock: 'Näytössä näkyy aika – käytä tätä osoitetta',
      program: 'Näyttö avasi valikkonsa – käytä tätä osoitetta',
    },
    skip: 'Ohita vaihe',
    programAfter:
      'Valikko on nyt auki. Miten siitä poistutaan tallentamatta, ei vielä tiedetä, paitsi katkaisemalla ajovirta 5 sekunniksi.',
    resetTitle: 'Osoitteet kadonneet?',
    resetText:
      'Oikosulje näytön L- ja C-pisteet: ohjelmointi- ja kello-osoite palaavat arvoihin 55 ja 56. Kerro siitä Leverille tässä ja aja opas uudelleen.',
    resetButton: 'Näyttö nollattiin: käytä osoitteita 55 ja 56',
  },

  // Developer tools: test accessories and feedback without a layout.
  developer: {
    title: 'Lisälaitteiden ja ilmaisimien testi',
    short: 'Lisälaitetesti',
    turnoutNumber: 'Vaihteen numero (kuten Rocon sovelluksessa)',
    output1: 'Lähtö 1',
    output2: 'Lähtö 2',
    askPosition: 'Kysy asento',
    dccAddress: (dccAddress: number, port: number) =>
      `DCC-dekooderin osoite ${dccAddress}, portti ${port + 1}`,
    queue: (count: number) =>
      count === 0
        ? 'Ei odottavia lisälaitekomentoja'
        : `${count} ${count === 1 ? 'lisälaitekomento odottaa' : 'lisälaitekomentoa odottaa'}`,
    accessoriesHeading: 'Havaitut lisälaitteet',
    noAccessories:
      'Ei vielä yhtään. Käännä jokin tästä tai toisesta sovelluksesta.',
    feedbackHeading: 'Ilmaisimet',
    noFeedback: 'Ilmaisimien tuloja ei ole ilmoitettu.',
    feedbackSources: {
      rbus: 'R-Bus',
      loconet: 'LocoNet-ilmaisimet',
      can: 'CAN-ilmaisimet',
    },
    occupiedOnly: 'Varatut tulot',
  },

  accessoryState: {
    unknown: 'Tuntematon',
    notSwitched: 'Ei käännetty virran kytkemisen jälkeen',
    output1: 'Lähtö 1',
    output2: 'Lähtö 2',
    invalid: 'Virheellinen ilmoitus',
    waiting: (output: number) => `Odotetaan lähtöä ${output}…`,
  },

  feedback: {
    occupied: 'Varattu',
    free: 'Vapaa',
    overload: (level: number) => `Ylikuorma ${level}`,
    input: (key: string) => {
      const [source, a, b] = key.split(':');
      switch (source) {
        case 'rbus':
          return `R-Bus-moduuli ${a}, tulo ${b}`;
        case 'loconet':
          return `LocoNet-osoite ${a}`;
        case 'can':
          return `CAN-moduuli ${a}, portti ${b}`;
        default:
          return key;
      }
    },
    locos: (addresses: number[]) => `Kalustoyksiköt: ${addresses.join(', ')}`,
  },
};
