// Kuratierte Steckbriefe berühmter Raumfahrt-Objekte.
// Bahndaten (Höhe, Inklination, Umlaufzeit) kommen für Objekte mit NORAD-ID
// täglich live von CelesTrak — hier stehen nur die Stammdaten.
// Neue Objekte: einfach Eintrag ergänzen, der Sync übernimmt den Rest.

export interface SpaceObjectSeed {
  slug: string;
  name: string;
  type: "telescope" | "station" | "probe" | "satellite" | "constellation";
  noradId?: number;
  cospar?: string;
  launchDate?: string;
  agencyName?: string;
  status: "active" | "retired";
  orbit: { de: string; en: string };
  description: { de: string; en: string };
  wiki: { de: string; en: string };
}

export const SPACE_OBJECTS: SpaceObjectSeed[] = [
  {
    slug: "hubble",
    name: "Hubble Space Telescope",
    type: "telescope",
    noradId: 20580,
    cospar: "1990-037B",
    launchDate: "1990-04-24",
    agencyName: "NASA / ESA",
    status: "active",
    orbit: { de: "Niedriger Erdorbit (~520 km)", en: "Low Earth orbit (~520 km)" },
    description: {
      de: "Das berühmteste Weltraumteleskop: Seit 1990 liefert Hubble Bilder im sichtbaren, UV- und nahen Infrarotlicht und hat unser Bild vom Universum revolutioniert — von der Altersbestimmung des Kosmos bis zu den Deep-Field-Aufnahmen. Fünf Space-Shuttle-Wartungsmissionen hielten es jung.",
      en: "The most famous space telescope: since 1990, Hubble has delivered images in visible, UV and near-infrared light and revolutionized our picture of the universe — from measuring the age of the cosmos to the Deep Field images. Five Space Shuttle servicing missions kept it young.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Hubble-Weltraumteleskop",
      en: "https://en.wikipedia.org/wiki/Hubble_Space_Telescope",
    },
  },
  {
    slug: "jwst",
    name: "James Webb Space Telescope",
    type: "telescope",
    cospar: "2021-130A",
    launchDate: "2021-12-25",
    agencyName: "NASA / ESA / CSA",
    status: "active",
    orbit: {
      de: "Halo-Orbit um den Lagrange-Punkt L2 (1,5 Mio. km von der Erde)",
      en: "Halo orbit around Lagrange point L2 (1.5 million km from Earth)",
    },
    description: {
      de: "Hubbles Nachfolger und das leistungsfähigste Weltraumteleskop aller Zeiten: Mit seinem 6,5-m-Spiegel beobachtet Webb im Infraroten die ersten Galaxien nach dem Urknall, Exoplaneten-Atmosphären und Sternentstehungsgebiete. Gestartet an Weihnachten 2021 auf einer Ariane 5.",
      en: "Hubble's successor and the most powerful space telescope ever built: with its 6.5 m mirror, Webb observes the first galaxies after the Big Bang, exoplanet atmospheres and star-forming regions in the infrared. Launched on Christmas Day 2021 on an Ariane 5.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/James-Webb-Weltraumteleskop",
      en: "https://en.wikipedia.org/wiki/James_Webb_Space_Telescope",
    },
  },
  {
    slug: "chandra",
    name: "Chandra X-ray Observatory",
    type: "telescope",
    noradId: 25867,
    cospar: "1999-040B",
    launchDate: "1999-07-23",
    agencyName: "NASA",
    status: "active",
    orbit: {
      de: "Hochelliptischer Erdorbit (ca. 14.000 × 134.000 km)",
      en: "Highly elliptical Earth orbit (approx. 14,000 × 134,000 km)",
    },
    description: {
      de: "Das Röntgenauge der NASA: Chandra beobachtet seit 1999 die heißesten und energiereichsten Regionen des Universums — Schwarze Löcher, Supernova-Überreste und Galaxienhaufen. Gestartet mit dem Space Shuttle Columbia.",
      en: "NASA's X-ray eye: since 1999, Chandra has observed the hottest, most energetic regions of the universe — black holes, supernova remnants and galaxy clusters. Launched aboard Space Shuttle Columbia.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Chandra_(Teleskop)",
      en: "https://en.wikipedia.org/wiki/Chandra_X-ray_Observatory",
    },
  },
  {
    slug: "euclid",
    name: "Euclid",
    type: "telescope",
    cospar: "2023-092A",
    launchDate: "2023-07-01",
    agencyName: "ESA",
    status: "active",
    orbit: { de: "Halo-Orbit um L2", en: "Halo orbit around L2" },
    description: {
      de: "ESAs „Detektiv der dunklen Seite“: Euclid kartiert Milliarden Galaxien über ein Drittel des Himmels, um Dunkle Materie und Dunkle Energie zu vermessen — die 95 % des Universums, die wir nicht sehen können.",
      en: "ESA's dark-universe detective: Euclid is mapping billions of galaxies across a third of the sky to measure dark matter and dark energy — the 95% of the universe we cannot see.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Euclid_(Weltraumteleskop)",
      en: "https://en.wikipedia.org/wiki/Euclid_(spacecraft)",
    },
  },
  {
    slug: "iss",
    name: "International Space Station (ISS)",
    type: "station",
    noradId: 25544,
    cospar: "1998-067A",
    launchDate: "1998-11-20",
    agencyName: "NASA / Roscosmos / ESA / JAXA / CSA",
    status: "active",
    orbit: { de: "Niedriger Erdorbit (~420 km, 51,6°)", en: "Low Earth orbit (~420 km, 51.6°)" },
    description: {
      de: "Das größte je gebaute Raumfahrzeug und seit November 2000 ununterbrochen bemannt: Die ISS ist fliegendes Labor, Testfeld für Langzeitmissionen und Symbol internationaler Zusammenarbeit. Sie umrundet die Erde alle ~90 Minuten und ist mit bloßem Auge sichtbar.",
      en: "The largest spacecraft ever built and continuously crewed since November 2000: the ISS is a flying laboratory, a testbed for long-duration missions and a symbol of international cooperation. It circles Earth every ~90 minutes and is visible to the naked eye.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Internationale_Raumstation",
      en: "https://en.wikipedia.org/wiki/International_Space_Station",
    },
  },
  {
    slug: "tiangong",
    name: "Tiangong (CSS)",
    type: "station",
    noradId: 48274,
    cospar: "2021-035A",
    launchDate: "2021-04-29",
    agencyName: "CMSA (China)",
    status: "active",
    orbit: { de: "Niedriger Erdorbit (~390 km, 41,5°)", en: "Low Earth orbit (~390 km, 41.5°)" },
    description: {
      de: "Chinas eigene Raumstation: Seit 2021 im Aufbau, besteht Tiangong aus dem Kernmodul Tianhe und den Labormodulen Wentian und Mengtian. Sie ist dauerhaft mit drei Taikonauten besetzt, die per Shenzhou-Raumschiff wechseln.",
      en: "China's own space station: under construction since 2021, Tiangong consists of the Tianhe core module and the Wentian and Mengtian lab modules. It is permanently crewed by three taikonauts rotating via Shenzhou spacecraft.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Chinesische_Raumstation",
      en: "https://en.wikipedia.org/wiki/Tiangong_space_station",
    },
  },
  {
    slug: "voyager-1",
    name: "Voyager 1",
    type: "probe",
    cospar: "1977-084A",
    launchDate: "1977-09-05",
    agencyName: "NASA",
    status: "active",
    orbit: {
      de: "Interstellarer Raum — über 24 Mrd. km von der Erde, das fernste Menschenwerk",
      en: "Interstellar space — over 24 billion km from Earth, the most distant human-made object",
    },
    description: {
      de: "Das am weitesten gereiste Objekt der Menschheit: Voyager 1 besuchte Jupiter und Saturn, machte das berühmte „Pale Blue Dot“-Foto und verließ 2012 als erstes Raumfahrzeug die Heliosphäre. An Bord: die Goldene Schallplatte mit Grüßen der Erde.",
      en: "Humanity's farthest traveler: Voyager 1 visited Jupiter and Saturn, took the famous 'Pale Blue Dot' photo and in 2012 became the first spacecraft to leave the heliosphere. On board: the Golden Record carrying greetings from Earth.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Voyager_1",
      en: "https://en.wikipedia.org/wiki/Voyager_1",
    },
  },
  {
    slug: "voyager-2",
    name: "Voyager 2",
    type: "probe",
    cospar: "1977-076A",
    launchDate: "1977-08-20",
    agencyName: "NASA",
    status: "active",
    orbit: { de: "Interstellarer Raum", en: "Interstellar space" },
    description: {
      de: "Die einzige Sonde, die alle vier Gasriesen besucht hat: Jupiter, Saturn, Uranus und Neptun — die „Grand Tour“. Seit 2018 ist auch Voyager 2 im interstellaren Raum unterwegs und sendet noch immer Daten.",
      en: "The only probe to have visited all four giant planets: Jupiter, Saturn, Uranus and Neptune — the 'Grand Tour'. Since 2018, Voyager 2 has also been traveling through interstellar space, still sending data.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Voyager_2",
      en: "https://en.wikipedia.org/wiki/Voyager_2",
    },
  },
  {
    slug: "parker-solar-probe",
    name: "Parker Solar Probe",
    type: "probe",
    cospar: "2018-065A",
    launchDate: "2018-08-12",
    agencyName: "NASA",
    status: "active",
    orbit: {
      de: "Elliptischer Sonnenorbit — nächster Punkt nur ~6,1 Mio. km über der Sonnenoberfläche",
      en: "Elliptical solar orbit — closest point just ~6.1 million km above the Sun's surface",
    },
    description: {
      de: "Das schnellste Raumfahrzeug aller Zeiten (bis zu 690.000 km/h): Parker „berührt“ die Sonne, fliegt durch ihre Korona und löst dabei Rätsel wie die extreme Korona-Hitze und die Entstehung des Sonnenwinds.",
      en: "The fastest spacecraft ever (up to 690,000 km/h): Parker 'touches' the Sun, flying through its corona to solve puzzles like the corona's extreme heat and the origin of the solar wind.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Parker_Solar_Probe",
      en: "https://en.wikipedia.org/wiki/Parker_Solar_Probe",
    },
  },
  {
    slug: "juice",
    name: "JUICE (Jupiter Icy Moons Explorer)",
    type: "probe",
    cospar: "2023-053A",
    launchDate: "2023-04-14",
    agencyName: "ESA",
    status: "active",
    orbit: {
      de: "Interplanetare Reise zum Jupiter (Ankunft 2031)",
      en: "Interplanetary cruise to Jupiter (arrival 2031)",
    },
    description: {
      de: "Europas Flaggschiff-Mission zu den Eismonden des Jupiter: JUICE untersucht ab 2031 Ganymed, Europa und Kallisto — Welten mit unterirdischen Ozeanen, die als Kandidaten für außerirdisches Leben gelten.",
      en: "Europe's flagship mission to Jupiter's icy moons: from 2031, JUICE will study Ganymede, Europa and Callisto — worlds with subsurface oceans considered candidates for extraterrestrial life.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/JUICE",
      en: "https://en.wikipedia.org/wiki/Jupiter_Icy_Moons_Explorer",
    },
  },
  {
    slug: "starlink",
    name: "Starlink",
    type: "constellation",
    agencyName: "SpaceX",
    status: "active",
    orbit: {
      de: "Megakonstellation im niedrigen Erdorbit (~550 km), über 7.000 aktive Satelliten",
      en: "Mega-constellation in low Earth orbit (~550 km), over 7,000 active satellites",
    },
    description: {
      de: "Das größte Satellitennetz der Geschichte: Starlink liefert Breitband-Internet bis in die entlegensten Winkel der Erde. Die Konstellation wächst mit fast jedem Falcon-9- und Starship-Start weiter — und prägt die Startstatistiken wie kein anderes Projekt.",
      en: "The largest satellite network in history: Starlink delivers broadband internet to the most remote corners of Earth. The constellation grows with nearly every Falcon 9 and Starship launch — shaping launch statistics like no other project.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Starlink",
      en: "https://en.wikipedia.org/wiki/Starlink",
    },
  },
  {
    slug: "sentinel-2a",
    name: "Sentinel-2A",
    type: "satellite",
    noradId: 40697,
    cospar: "2015-028A",
    launchDate: "2015-06-23",
    agencyName: "ESA / Copernicus",
    status: "active",
    orbit: { de: "Sonnensynchroner Orbit (~786 km)", en: "Sun-synchronous orbit (~786 km)" },
    description: {
      de: "Europas scharfes Auge auf die Erde: Sentinel-2A liefert im Copernicus-Programm hochauflösende Multispektralbilder für Landwirtschaft, Waldüberwachung und Katastrophenhilfe — frei verfügbar für alle.",
      en: "Europe's sharp eye on Earth: within the Copernicus programme, Sentinel-2A delivers high-resolution multispectral imagery for agriculture, forest monitoring and disaster response — freely available to everyone.",
    },
    wiki: {
      de: "https://de.wikipedia.org/wiki/Sentinel-2",
      en: "https://en.wikipedia.org/wiki/Sentinel-2",
    },
  },
];
