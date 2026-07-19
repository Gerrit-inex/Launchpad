// Kuratierte Technik-Daten (Triebwerke, Treibstoff) für bekannte Raketen.
// Die Launch Library liefert diese Angaben nicht strukturiert — hier gepflegt,
// jeweils mit Quellenangabe. Bei Bedarf einfach erweitern.

export interface EngineSpec {
  stage: "1" | "2" | "3" | "boosters" | "kick";
  engine: string;
  propellant: string;
}

export interface RocketTech {
  // Übereinstimmung mit Config-Name oder Familie (Kleinschreibung, "beginnt mit")
  match: string[];
  engines: EngineSpec[];
  sources: { title: string; url: string }[];
}

export const ROCKET_TECH: RocketTech[] = [
  {
    match: ["falcon 9"],
    engines: [
      { stage: "1", engine: "9× SpaceX Merlin 1D", propellant: "RP-1 (Kerosin) / Flüssigsauerstoff" },
      { stage: "2", engine: "1× Merlin 1D Vacuum", propellant: "RP-1 / Flüssigsauerstoff" },
    ],
    sources: [
      { title: "SpaceX — Falcon 9", url: "https://www.spacex.com/vehicles/falcon-9/" },
      { title: "Wikipedia — Falcon 9", url: "https://de.wikipedia.org/wiki/Falcon_9" },
    ],
  },
  {
    match: ["falcon heavy"],
    engines: [
      { stage: "1", engine: "27× Merlin 1D (3 Cores)", propellant: "RP-1 / Flüssigsauerstoff" },
      { stage: "2", engine: "1× Merlin 1D Vacuum", propellant: "RP-1 / Flüssigsauerstoff" },
    ],
    sources: [
      { title: "SpaceX — Falcon Heavy", url: "https://www.spacex.com/vehicles/falcon-heavy/" },
      { title: "Wikipedia — Falcon Heavy", url: "https://de.wikipedia.org/wiki/Falcon_Heavy" },
    ],
  },
  {
    match: ["starship"],
    engines: [
      { stage: "1", engine: "Super Heavy: 33× Raptor", propellant: "Flüssigmethan / Flüssigsauerstoff" },
      { stage: "2", engine: "Ship: 3× Raptor + 3× Raptor Vacuum", propellant: "Flüssigmethan / Flüssigsauerstoff" },
    ],
    sources: [
      { title: "SpaceX — Starship", url: "https://www.spacex.com/vehicles/starship/" },
      { title: "Wikipedia — Starship", url: "https://de.wikipedia.org/wiki/Starship" },
    ],
  },
  {
    match: ["electron"],
    engines: [
      { stage: "1", engine: "9× Rutherford (elektrische Treibstoffpumpen)", propellant: "RP-1 / Flüssigsauerstoff" },
      { stage: "2", engine: "1× Rutherford Vacuum", propellant: "RP-1 / Flüssigsauerstoff" },
      { stage: "kick", engine: "Curie Kick Stage", propellant: "lagerf. Treibstoff" },
    ],
    sources: [
      { title: "Rocket Lab — Electron", url: "https://rocketlabcorp.com/launch/electron/" },
      { title: "Wikipedia — Electron", url: "https://de.wikipedia.org/wiki/Electron_(Rakete)" },
    ],
  },
  {
    match: ["neutron"],
    engines: [
      { stage: "1", engine: "9× Archimedes", propellant: "Flüssigmethan / Flüssigsauerstoff" },
      { stage: "2", engine: "1× Archimedes Vacuum", propellant: "Flüssigmethan / Flüssigsauerstoff" },
    ],
    sources: [
      { title: "Rocket Lab — Neutron", url: "https://rocketlabcorp.com/launch/neutron/" },
      { title: "Wikipedia — Neutron", url: "https://en.wikipedia.org/wiki/Rocket_Lab_Neutron" },
    ],
  },
  {
    match: ["ariane 5"],
    engines: [
      { stage: "boosters", engine: "2× EAP-Feststoffbooster (P241)", propellant: "Feststoff (HTPB)" },
      { stage: "1", engine: "1× Vulcain 2", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
      { stage: "2", engine: "1× HM7B (ECA)", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
    ],
    sources: [{ title: "Wikipedia — Ariane 5", url: "https://de.wikipedia.org/wiki/Ariane_5" }],
  },
  {
    match: ["ariane 6"],
    engines: [
      { stage: "boosters", engine: "2 oder 4× P120C-Feststoffbooster", propellant: "Feststoff (HTPB)" },
      { stage: "1", engine: "1× Vulcain 2.1", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
      { stage: "2", engine: "1× Vinci (wiederzündbar)", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
    ],
    sources: [
      { title: "ESA — Ariane 6", url: "https://www.esa.int/Enabling_Support/Space_Transportation/Ariane_6" },
      { title: "Wikipedia — Ariane 6", url: "https://de.wikipedia.org/wiki/Ariane_6" },
    ],
  },
  {
    match: ["vega"],
    engines: [
      { stage: "1", engine: "P80 / P120C (Vega-C)", propellant: "Feststoff" },
      { stage: "2", engine: "Zefiro 40/23 + Zefiro 9", propellant: "Feststoff" },
      { stage: "kick", engine: "AVUM(+)", propellant: "UDMH / Stickstofftetroxid" },
    ],
    sources: [{ title: "Wikipedia — Vega", url: "https://de.wikipedia.org/wiki/Vega_(Rakete)" }],
  },
  {
    match: ["soyuz"],
    engines: [
      { stage: "boosters", engine: "4× RD-107A", propellant: "Kerosin / Flüssigsauerstoff" },
      { stage: "1", engine: "1× RD-108A (Zentralblock)", propellant: "Kerosin / Flüssigsauerstoff" },
      { stage: "2", engine: "RD-0110 / RD-0124", propellant: "Kerosin / Flüssigsauerstoff" },
      { stage: "kick", engine: "Fregat (optional)", propellant: "UDMH / Stickstofftetroxid" },
    ],
    sources: [{ title: "Wikipedia — Sojus (Rakete)", url: "https://de.wikipedia.org/wiki/Sojus_(Rakete)" }],
  },
  {
    match: ["proton"],
    engines: [
      { stage: "1", engine: "6× RD-275M", propellant: "UDMH / Stickstofftetroxid" },
      { stage: "2", engine: "3× RD-0210 + 1× RD-0211", propellant: "UDMH / Stickstofftetroxid" },
      { stage: "3", engine: "RD-0213/0214, Briz-M (optional)", propellant: "UDMH / Stickstofftetroxid" },
    ],
    sources: [{ title: "Wikipedia — Proton", url: "https://de.wikipedia.org/wiki/Proton_(Rakete)" }],
  },
  {
    match: ["atlas v"],
    engines: [
      { stage: "boosters", engine: "0–5× AJ-60A / GEM-63", propellant: "Feststoff" },
      { stage: "1", engine: "1× RD-180", propellant: "RP-1 / Flüssigsauerstoff" },
      { stage: "2", engine: "Centaur: 1–2× RL10", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
    ],
    sources: [{ title: "Wikipedia — Atlas V", url: "https://de.wikipedia.org/wiki/Atlas_V" }],
  },
  {
    match: ["vulcan"],
    engines: [
      { stage: "boosters", engine: "0–6× GEM-63XL", propellant: "Feststoff" },
      { stage: "1", engine: "2× Blue Origin BE-4", propellant: "Flüssigmethan / Flüssigsauerstoff" },
      { stage: "2", engine: "Centaur V: 2× RL10C", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
    ],
    sources: [
      { title: "ULA — Vulcan", url: "https://www.ulalaunch.com/rockets/vulcan-centaur" },
      { title: "Wikipedia — Vulcan Centaur", url: "https://de.wikipedia.org/wiki/Vulcan_Centaur" },
    ],
  },
  {
    match: ["sls", "space launch system"],
    engines: [
      { stage: "boosters", engine: "2× Fünf-Segment-Feststoffbooster", propellant: "Feststoff (PBAN)" },
      { stage: "1", engine: "4× Aerojet RS-25", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
      { stage: "2", engine: "ICPS: 1× RL10", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
    ],
    sources: [{ title: "NASA — SLS", url: "https://www.nasa.gov/humans-in-space/space-launch-system/" }],
  },
  {
    match: ["new glenn"],
    engines: [
      { stage: "1", engine: "7× BE-4", propellant: "Flüssigmethan / Flüssigsauerstoff" },
      { stage: "2", engine: "2× BE-3U", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
    ],
    sources: [
      { title: "Blue Origin — New Glenn", url: "https://www.blueorigin.com/new-glenn" },
      { title: "Wikipedia — New Glenn", url: "https://de.wikipedia.org/wiki/New_Glenn" },
    ],
  },
  {
    match: ["long march 5", "langer marsch 5"],
    engines: [
      { stage: "boosters", engine: "4 Booster mit je 2× YF-100", propellant: "Kerosin / Flüssigsauerstoff" },
      { stage: "1", engine: "2× YF-77", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
      { stage: "2", engine: "2× YF-75D", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
    ],
    sources: [{ title: "Wikipedia — Langer Marsch 5", url: "https://de.wikipedia.org/wiki/Langer_Marsch_5" }],
  },
  {
    match: ["h3"],
    engines: [
      { stage: "boosters", engine: "0–4× SRB-3", propellant: "Feststoff" },
      { stage: "1", engine: "2–3× LE-9", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
      { stage: "2", engine: "1× LE-5B-3", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
    ],
    sources: [{ title: "Wikipedia — H3 (Rakete)", url: "https://de.wikipedia.org/wiki/H3_(Rakete)" }],
  },
  {
    match: ["lvm3", "gslv mk iii"],
    engines: [
      { stage: "boosters", engine: "2× S200-Feststoffbooster", propellant: "Feststoff (HTPB)" },
      { stage: "1", engine: "L110: 2× Vikas", propellant: "UDMH / Stickstofftetroxid" },
      { stage: "2", engine: "C25: 1× CE-20", propellant: "Flüssigwasserstoff / Flüssigsauerstoff" },
    ],
    sources: [{ title: "Wikipedia — LVM3", url: "https://en.wikipedia.org/wiki/LVM3" }],
  },
  {
    match: ["spectrum"],
    engines: [
      { stage: "1", engine: "9× Aquila", propellant: "Propan / Flüssigsauerstoff" },
      { stage: "2", engine: "1× Aquila Vacuum", propellant: "Propan / Flüssigsauerstoff" },
    ],
    sources: [
      { title: "Isar Aerospace — Spectrum", url: "https://www.isaraerospace.com/spectrum" },
      { title: "Wikipedia — Spectrum", url: "https://de.wikipedia.org/wiki/Spectrum_(Rakete)" },
    ],
  },
];

export function findRocketTech(
  name: string,
  fullName?: string | null,
  family?: string | null,
): RocketTech | undefined {
  const haystacks = [name, fullName ?? "", family ?? ""].map((s) => s.toLowerCase());
  return ROCKET_TECH.find((t) =>
    t.match.some((m) => haystacks.some((h) => h.startsWith(m) || h.includes(m))),
  );
}
