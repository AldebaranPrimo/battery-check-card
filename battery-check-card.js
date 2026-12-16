/*
 * Battery Check Card — a Home Assistant dashboard card that finds every battery in your home and tells you which ones
 * to replace now. Full colour = something to do, dimmed = fine.
 *
 * Finds sensors with device_class "battery" (percent) and binary sensors with device_class "battery" (on = low)
 * by itself; groups them by what the device does (or by area) and keeps phones, watches and trackers apart.
 * From 1.2.0 a battery is judged on its stable level (median of the last 72 hours of real readings, from long-term
 * statistics), not on the last value: dips from cold or load do not come and go. A reading of 0 is not a battery level
 * but a missing signal, unless the level was seen going down before it and the device still sends its other readings.
 * A silent sensor is "probably exhausted" only after a long run of real low readings; a sensor that goes silent with a
 * good battery is just not responding.
 * https://github.com/AldebaranPrimo/battery-check-card — MIT licence.
 */
const VERSION = "1.3.1";

const STRINGS = {
  en: {
    title: "Batteries",
    replace: (names) => `Replace batteries: ${names}`,
    watch: (names) => `Batteries running low: ${names}`,
    allGood: (low, m) => `All ${m ? "responding " : ""}batteries above ${low}%`,
    summaryBad: (n, w, m, ok, x) => `${x ? `${x} probably exhausted · ` : ""}${n} to replace · ${w} running low · ${m} not responding · ${ok} fine`,
    summaryWatch: (c, m, ok) => `None below ${c}% · ${m} not responding · ${ok} fine`,
    summaryGood: (ok, m) => `${ok} sensors · ${m} not responding`,
    head: (s, m) => `${s} sensors · ${m} mobile devices`,
    groupReplace: (c) => (c === null ? "Replace" : `Replace (below ${c}%)`),
    groupWatch: (c, l) => `Keep an eye on (${c}–${l}%)`,
    groupDead: "Not responding",
    groupExhausted: "Probably exhausted (silent after a long low run)",
    empty: "empty",
    exhausted: (t, v) => `silent ${t}, was at ${v}%`,
    now: (v) => `now ${v}%`,
    groupOk: (l) => `Fine (${l}% and above)`,
    groupMobile: "Phones, watches and trackers",
    low: "low",
    changed: (t) => `changed ${t}`,
    silent: (t) => `not responding (${t})`,
    notify: "Low-battery notification", notifyOn: "on", notifyOff: "off", notifyMissing: "not found",
    trend: "last 30 days",
    charging: "charging", full: "fully charged", discharging: "in use", notCharging: "not charging",
    and: "and", more: (n) => `${n} more`,
    footer: "Tap a battery for its details.",
    none: "No batteries found. Check that your battery sensors have device_class: battery.",
    categories: { safety: "Safety", openings: "Doors and windows", motion: "Motion", climate: "Climate",
      buttons: "Buttons and remotes", other: "Other", noArea: "No area" },
  },
  it: {
    title: "Pile",
    replace: (names) => `Cambia le pile: ${names}`,
    watch: (names) => `Pile in calo: ${names}`,
    allGood: (low, m) => `Tutte le pile ${m ? "che rispondono sono " : ""}sopra il ${low}%`,
    summaryBad: (n, w, m, ok, x) => `${x ? `${x} probabilmente esaurit${x === 1 ? "a" : "e"} · ` : ""}${n} da cambiare · ${w} in calo · ${m} non rispondono · ${ok} a posto`,
    summaryWatch: (c, m, ok) => `Nessuna sotto il ${c}% · ${m} non rispondono · ${ok} a posto`,
    summaryGood: (ok, m) => `${ok} sensori · ${m} non rispondono`,
    head: (s, m) => `${s} sensori · ${m} dispositivi mobili`,
    groupReplace: (c) => (c === null ? "Da cambiare" : `Da cambiare (sotto il ${c}%)`),
    groupWatch: (c, l) => `Da tenere d'occhio (${c}-${l}%)`,
    groupDead: "Non rispondono",
    groupExhausted: "Probabilmente esaurite (zitte dopo un lungo periodo basse)",
    empty: "finita",
    exhausted: (t, v) => `zitta ${t}, era al ${v}%`,
    now: (v) => `adesso ${v}%`,
    groupOk: (l) => `A posto (dal ${l}% in su)`,
    groupMobile: "Telefoni, orologi e tracker",
    low: "bassa",
    changed: (t) => `cambiato ${t}`,
    silent: (t) => `non risponde (${t})`,
    notify: "Notifica pile scariche", notifyOn: "attiva", notifyOff: "spenta", notifyMissing: "non trovata",
    trend: "ultimi 30 giorni",
    charging: "in carica", full: "carica completa", discharging: "in uso", notCharging: "non in carica",
    and: "e", more: (n) => `altre ${n}`,
    footer: "Tocca una pila per i dettagli.",
    none: "Nessuna pila trovata. Controlla che i sensori delle pile abbiano device_class: battery.",
    categories: { safety: "Sicurezza", openings: "Porte e finestre", motion: "Movimento", climate: "Clima",
      buttons: "Pulsanti e telecomandi", other: "Altro", noArea: "Senza area" },
  },
  cs: {
    title: "Baterie",
    replace: (names) => `Vyměnit baterie: ${names}`,
    watch: (names) => `Docházející baterie: ${names}`,
    allGood: (low, m) => `Všechny baterie${m ? ", které odpovídají, mají" : ""} nad ${low} %`,
    summaryBad: (n, w, m, ok, x) => `${x ? `${x} pravděpodobně ${x === 1 ? "vybitá" : x < 5 ? "vybité" : "vybitých"} · ` : ""}${n} k výměně · ${w} dochází · ${m} neodpovídá · ${ok} v pořádku`,
    summaryWatch: (c, m, ok) => `Žádná pod ${c} % · ${m} neodpovídá · ${ok} v pořádku`,
    summaryGood: (ok, m) => `${ok} senzorů · ${m} neodpovídá`,
    head: (s, m) => `${s} senzorů · ${m} mobilních zařízení`,
    groupReplace: (c) => (c === null ? "Vyměnit" : `Vyměnit (pod ${c} %)`),
    groupWatch: (c, l) => `Sledovat (${c}–${l} %)`,
    groupDead: "Neodpovídá",
    groupExhausted: "Pravděpodobně vybité (mlčí po dlouhém období nízkého stavu)",
    empty: "vybitá",
    exhausted: (t, v) => `neodpovídá (${t}), naposledy ${v} %`,
    now: (v) => `nyní ${v} %`,
    groupOk: (l) => `V pořádku (${l} % a více)`,
    groupMobile: "Telefony, hodinky a lokátory",
    low: "slabá",
    changed: (t) => `změněno ${t}`,
    silent: (t) => `neodpovídá (${t})`,
    notify: "Upozornění na vybitou baterii", notifyOn: "zapnuto", notifyOff: "vypnuto", notifyMissing: "nenalezeno",
    trend: "posledních 30 dní",
    charging: "nabíjení", full: "plně nabito", discharging: "používá se", notCharging: "nenabíjí se",
    and: "a", more: (n) => `dalších ${n}`,
    footer: "Klepnutím na baterii zobrazíte podrobnosti.",
    none: "Nebyly nalezeny žádné baterie. Zkontrolujte, zda mají vaše senzory baterií nastaveno device_class: battery.",
    categories: { safety: "Bezpečnost", openings: "Dveře a okna", motion: "Pohyb", climate: "Klima",
      buttons: "Tlačítka a ovladače", other: "Ostatní", noArea: "Bez místnosti" },
  },
};

const COLORS = {
  red: ["#d6453d", "#ffffff"],
  amber: ["#f2a33a", "#2a1a00"],
  blue: ["#3d7be0", "#ffffff"],
  green: ["#3aa55c", "#ffffff"],
  grey: ["#6b7078", "#ffffff"],
};
const UNAVAILABLE = ["unavailable", "unknown", "none", ""];

// Category from the other entities of the same device, in this order (the first match wins).
const CATEGORY_RULES = [
  ["safety", ["smoke", "carbon_monoxide", "gas", "moisture", "safety", "problem"]],
  ["openings", ["door", "window", "opening", "garage_door", "lock"]],
  ["motion", ["motion", "occupancy", "presence", "vibration"]],
  ["climate", ["temperature", "humidity", "atmospheric_pressure", "pressure", "co2", "carbon_dioxide", "pm25", "volatile_organic_compounds", "volatile_organic_compounds_parts"]],
  ["buttons", ["button", "event", "remote"]],
];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const checkLanguage = (v) => {
  if (v === undefined || v === null || v === "") return;
  let ok = typeof v === "string";
  try { ok = ok && Intl.getCanonicalLocales(v).length > 0; } catch (e) { ok = false; }
  if (!ok) throw new Error("language must be a language code like en or it-IT");
};
const num = (st) => {
  if (!st || UNAVAILABLE.includes(String(st.state).toLowerCase())) return null;
  const v = parseFloat(st.state);
  return Number.isFinite(v) ? v : null;
};
const glob = (pattern) => new RegExp("^" + String(pattern).split("*").map((p) => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$");
// name_prefix and name_suffix: a text or a list of texts, longest first; blank entries are ignored
const affixes = (v) => [].concat(v ?? []).filter((x) => x.trim()).sort((a, b) => b.length - a.length);
// removes one prefix and one suffix (the longest that matches), compared literally, upper and lower case alike
const strip = (name, prefixes, suffixes) => {
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const p = prefixes.find((x) => same(name.slice(0, x.length), x));
  if (p) name = name.slice(p.length).trim();
  const q = suffixes.find((x) => same(name.slice(-x.length), x));
  return q ? name.slice(0, -q.length).trim() : name;
};

class BatteryCheckCard extends HTMLElement {
  static getStubConfig() { return {}; }

  setConfig(config) {
    for (const k of ["exclude", "include", "mobile"]) if (config[k] !== undefined && !Array.isArray(config[k])) throw new Error(`${k} must be a list`);
    if (config.names !== undefined && (typeof config.names !== "object" || config.names === null || Array.isArray(config.names)
      || !Object.values(config.names).every((n) => typeof n === "string"))) throw new Error("names must be a map of entity_id: name");
    for (const k of ["name_prefix", "name_suffix"]) if (config[k] !== undefined && ![].concat(config[k]).every((x) => typeof x === "string")) throw new Error(`${k} must be a text or a list of texts`);
    checkLanguage(config.language);
    if (config.categories !== undefined && (typeof config.categories !== "object" || config.categories === null || Array.isArray(config.categories)
      || !Object.values(config.categories).every(Array.isArray))) throw new Error("categories must be a map of group name: list of entity ids");
    if (config.group_by !== undefined && !["category", "area", "none"].includes(config.group_by)) throw new Error("group_by must be category, area or none");
    for (const k of ["stable_hours", "exhausted_hours", "exhausted_below"]) if (config[k] !== undefined && !(Number.isFinite(config[k]) && config[k] >= 0)) throw new Error(`${k} must be a number from 0 up`);
    this._config = { critical: 20, low: 50, exclude: [], include: [], mobile: [], names: {}, group_by: "category",
      categories: {}, show_mobile: true, show_ok: true, show_storage: false, trend: true,
      stable_hours: 72, exhausted_hours: 48, exhausted_below: 25, ...config };
    const { critical, low } = this._config;
    if (![critical, low].every((v) => Number.isFinite(v) && v >= 0 && v <= 100)) throw new Error("critical and low must be numbers from 0 to 100");
    if (!(critical < low)) throw new Error("critical must be lower than low");
    this._exclude = this._config.exclude.map(glob);
    this._prefixes = affixes(this._config.name_prefix);
    this._suffixes = affixes(this._config.name_suffix);
    // the stable levels depend on these options: when one changes they are worked out again, not kept for 30 minutes
    const { stable_hours, exhausted_hours, exhausted_below, include, exclude, mobile, show_storage } = this._config;
    const stableKey = JSON.stringify([stable_hours, exhausted_hours, exhausted_below, include, exclude, mobile, show_storage]);
    if (stableKey !== this._stableKey) { this._stableKey = stableKey; this._stable = null; this._stableAt = 0; this._stableBusy = null; }
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    this._sig = null;
    if (this._hass) this.hass = this._hass;
  }

  set hass(hass) {
    this._hass = hass;
    const d = this._data();
    const nid = this._config.notify_entity;
    const sig = d.all.map((b) => `${b.id}=${b.st?.state},${b.flagged},${b.charge}`).join("|") + (nid ? `|${nid}=${hass.states?.[nid]?.state}` : "") + "|" + Math.floor(Date.now() / 300000) + "|" + this._lang().locale;
    if (sig === this._sig) return;
    this._sig = sig;
    this._render(d);
    if (this._config.stable_hours) this._loadStable(d);
    if (this._config.trend) this._loadTrend(d);
  }

  getCardSize() { return 6; }
  getGridOptions() { return { columns: "full" }; }

  _lang() {
    const loc = this._config.language || this._hass?.locale?.language || this._hass?.language || "en";
    const short = String(loc).slice(0, 2).toLowerCase();
    return { s: STRINGS[short] || STRINGS.en, locale: loc };
  }
  _fmt(v) { return new Intl.NumberFormat(this._lang().locale, { maximumFractionDigits: 0 }).format(v); }
  _ago(date) {
    const sec = (new Date(date) - Date.now()) / 1000;
    if (!Number.isFinite(sec)) return "";
    const rtf = new Intl.RelativeTimeFormat(this._lang().locale, { numeric: "auto" });
    const a = Math.abs(sec);
    if (a < 3600) return rtf.format(Math.round(sec / 60), "minute");
    if (a < 129600) return rtf.format(Math.round(sec / 3600), "hour");
    return rtf.format(Math.round(sec / 86400), "day");
  }
  _list(names, max = 4) {
    const { s } = this._lang();
    const n = names.slice(0, max), rest = names.length - n.length;
    if (rest > 0) n.push(s.more(rest));
    return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} ${s.and} ${n[n.length - 1]}`;
  }

  // Everything the card shows, worked out from hass.states plus the entity and device registries.
  _data() {
    const c = this._config, h = this._hass, states = h?.states || {}, reg = h?.entities || {}, devs = h?.devices || {}, areas = h?.areas || {};
    const siblings = {};
    for (const [id, e] of Object.entries(reg)) if (e.device_id) (siblings[e.device_id] = siblings[e.device_id] || []).push(id);
    const kinds = (dev, self) => (siblings[dev] || []).filter((x) => x !== self).map((x) => states[x]?.attributes?.device_class || x.split(".")[0]);
    // user-defined groups win over the automatic category; a group keeps the position it has in the config
    const custom = {};
    Object.entries(c.categories).forEach(([g, ids], i) => ids.forEach((id) => { if (!(id in custom)) custom[id] = { g, i }; }));
    const excluded = (id) => this._exclude.some((r) => r.test(id));

    const pctIds = Object.keys(states).filter((id) => (id.startsWith("sensor.") && states[id].attributes.device_class === "battery") || c.include.includes(id));
    // the device still sends: another entity of it, not a battery, was updated in the last 24 hours and at least an hour after
    // the battery (a restart of Home Assistant gives every entity the same date, silent ones too)
    const time = (id) => new Date(states[id]?.last_updated).getTime();
    const alive = (id) => (siblings[reg[id]?.device_id] || []).some((x) => /^(binary_)?sensor\./.test(x) && states[x] && !pctIds.includes(x)
      && states[x].attributes.device_class !== "battery" && !UNAVAILABLE.includes(states[x].state) && Date.now() - time(x) < 86400000 && time(x) - time(id) >= 3600000);
    const devWithPct = new Set(pctIds.map((id) => reg[id]?.device_id).filter(Boolean));
    const lowIds = Object.keys(states).filter((id) => id.startsWith("binary_sensor.") && states[id].attributes.device_class === "battery");
    // devices with a percent sensor whose low-battery binary sensor says "low": their percent tile goes in Replace
    const flaggedDev = new Set(lowIds.filter((id) => !excluded(id) && states[id].state === "on" && devWithPct.has(reg[id]?.device_id)).map((id) => reg[id].device_id));

    const make = (id, binary) => {
      const st = states[id], e = reg[id] || {}, dev = devs[e.device_id] || {};
      const k = kinds(e.device_id, id);
      const chargeId = id.replace(/_battery_level(_\d+)?$/, "_battery_state$1");
      const charge = chargeId !== id && states[chargeId] ? states[chargeId].state : null;
      const mobile = c.mobile.includes(id) || charge !== null || k.includes("device_tracker");
      const storage = !mobile && k.includes("current") && (k.includes("voltage") || k.includes("power"));
      const category = (CATEGORY_RULES.find(([, cls]) => cls.some((x) => k.includes(x))) || ["other"])[0];
      const areaId = e.area_id || dev.area_id;
      const raw = c.names[id] || st.attributes.friendly_name || "";
      let name = raw.replace(/\s*(battery(\s*(level|low))?|batteria(\s*(livello|bassa|scarica))?)\s*$|(^|\s+)((úroveň|stav|slabá)\s+)?bateri[eí]\s*$/i, "").trim();
      const cut = (n) => strip(n, this._prefixes, this._suffixes);
      if (!c.names[id]) name = cut(name);
      if (!name) { const own = dev.name_by_user || dev.name || ""; name = cut(own) || own || id; }
      if (!c.names[id]) name = name.replace(/^./, (x) => x.toUpperCase());
      const now = binary ? null : num(st), sb = !binary && !mobile && c.stable_hours ? this._stable?.[id] : null;
      // the present state always comes first, the statistics may be 30 minutes old: a reading above 0 is never silent (and
      // closes the silence they found), no reading is silent at once, a 0 only if there were no real readings for 24 hours
      if (sb && now > 0) sb.silent = sb.exhausted = false, sb.since = null;
      const quiet = !!sb && (now === null || (now <= 0 && sb.silent));
      // flat: at 0 for 24 hours after its level was seen going down, on a device that still sends its other readings
      const flat = quiet && now === 0 && sb.silent && sb.dropped && alive(id);
      // stable level when there are enough real readings, else the current value; a 0 is never a level (missing signal)
      let value = now !== null && now <= 0 && c.stable_hours && !mobile ? null : now;
      if (sb) value = quiet ? null : sb.level ?? value;
      return { id, st, name, binary, value, now, flat, exhausted: quiet && !flat && sb.exhausted, silentSince: quiet ? sb.since : null, before: sb?.before, lowFlag: binary && st.state === "on", flagged: !binary && flaggedDev.has(e.device_id), deadBinary: binary && UNAVAILABLE.includes(st.state),
        mobile, storage, category, group: custom[id] || null, area: areaId && areas[areaId] ? areas[areaId].name : null, charge };
    };

    const all = [
      ...pctIds.filter((id) => !excluded(id)).map((id) => make(id, false)),
      // a low-battery binary sensor is a tile of its own only when its device has no percent sensor
      ...lowIds.filter((id) => !excluded(id) && !devWithPct.has(reg[id]?.device_id)).map((id) => make(id, true)),
    ].filter((b) => c.show_storage || !b.storage);

    const fixed = all.filter((b) => !b.mobile);
    const level = (b) => (b.flat ? 0 : b.value ?? 999), order = (a, b) => level(a) - level(b) || a.name.localeCompare(b.name);
    const pctFixed = fixed.filter((b) => !b.binary);
    return {
      all,
      replace: [...pctFixed.filter((b) => !b.exhausted && (b.flagged || b.flat || (b.value !== null && b.value < c.critical))).sort(order), ...fixed.filter((b) => b.lowFlag)],
      watch: pctFixed.filter((b) => !b.flagged && b.value !== null && b.value >= c.critical && b.value < c.low).sort(order),
      ok: [...pctFixed.filter((b) => !b.flagged && b.value !== null && b.value >= c.low).sort(order),
        ...fixed.filter((b) => b.binary && !b.lowFlag && !b.deadBinary)],
      exhausted: pctFixed.filter((b) => b.exhausted).sort((a, b) => a.name.localeCompare(b.name)),
      dead: fixed.filter((b) => !b.flagged && !b.flat && !b.exhausted && (b.binary ? b.deadBinary : b.value === null)).sort((a, b) => a.name.localeCompare(b.name)),
      mobile: all.filter((b) => b.mobile).sort(order),
    };
  }

  // Stable level from hourly long-term statistics (refreshed every 30 minutes): median of the real readings (above 0)
  // of the last stable_hours, if there are at least 24; a battery above 80% for 6 hours was replaced and counts at once.
  // Silent = no current reading, or a current 0 and no real reading for 24 hours. Exhausted = silent for 24 hours after at
  // least exhausted_hours hours of real readings below exhausted_below in the 7 days before, and a median of the last 24
  // of them below it too. Dropped = in the 7 days before the last real reading at least 24 hours of real readings, and a
  // median of the last 12 of them below exhausted_below: without it a 0 is only a missing signal. _data() applies these results
  // to the present state, which may have changed in the meantime.
  async _loadStable(d) {
    const c = this._config, ids = d.all.filter((b) => !b.binary && !b.mobile).map((b) => b.id);
    if (!ids.length || !this._hass?.callWS || this._stableBusy || (this._stableAt && Date.now() - this._stableAt < 1800000)) return;
    const job = this._stableBusy = {};  // setConfig clears it when the options change: a late answer is then dropped
    const H = 3600000, now = Date.now(), median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const read = async (list, hours) => {
      const r = await this._hass.callWS({ type: "recorder/statistics_during_period", start_time: new Date(now - hours * H).toISOString(), period: "hour", statistic_ids: list, types: ["mean", "min", "max"] });
      const out = {};
      // an hour with a 0 in it has a mean pulled down by missing signals: its highest reading is used instead
      for (const [id, rows] of Object.entries(r || {})) out[id] = rows.map((x) => ({ t: new Date(x.start).getTime(), v: Number.isFinite(x.min) && x.min <= 0 ? x.max : x.mean })).filter((x) => Number.isFinite(x.v) && x.v > 0);
      return out;
    };
    try {
      const recent = await read(ids, Math.max(c.stable_hours, 26)), st = this._hass.states, res = {};
      // 26 hours at least: the last hour or two are not in the statistics yet, and a level needs 24 readings
      // unheard = no real reading for 24 hours; a current 0 between real readings is just a missing message
      const unheard = (id) => { const p = recent[id] || []; return !p.length || now - (p[p.length - 1].t + H) >= 24 * H; };
      const quiet = ids.filter((id) => { const v = num(st[id]); return v === null || (v <= 0 && unheard(id)); });
      const long = quiet.length ? await read(quiet, 30 * 24) : {};
      for (const id of ids) {
        // after 24 hours of silence a battery starts over (it may have been replaced): older readings do not count
        const p = [];
        if (!unheard(id)) for (const x of recent[id]) { if (p.length && x.t - p[p.length - 1].t > 24 * H) p.length = 0; p.push(x); }
        const last6 = p.slice(-6), level = p.length < 24 ? null : Math.min(...last6.map((x) => x.v)) >= 80 ? p[p.length - 1].v : Math.round(median(p.map((x) => x.v)));
        if (!quiet.includes(id)) { res[id] = { level, silent: false, exhausted: false, since: null }; continue; }
        const q = long[id] || [], lastReal = q.length ? q[q.length - 1].t + H : null;
        const lc = new Date(st[id]?.last_changed).getTime();
        const since = Math.min(...[lastReal, lc].filter(Number.isFinite), now);
        const before = q.filter((x) => x.t < since && x.t >= since - 7 * 24 * H).map((x) => x.v);
        const tail = before.slice(-24);
        const exhausted = now - since >= 24 * H && before.filter((v) => v < c.exhausted_below).length >= c.exhausted_hours && tail.length > 0 && median(tail) < c.exhausted_below;
        const last7 = q.filter((x) => x.t >= lastReal - 7 * 24 * H);
        const dropped = last7.length >= 24 && median(last7.slice(-12).map((x) => x.v)) < c.exhausted_below;
        res[id] = { level, silent: unheard(id), exhausted, dropped, since, before: tail.length ? Math.round(median(tail)) : null };
      }
      if (this._stableBusy !== job) return;
      this._stable = res; this._stableAt = Date.now();
    } catch (e) {
      if (this._stableBusy !== job) return;
      this._stable = null; this._stableAt = Date.now();
    }
    this._stableBusy = null;
    const fresh = this._data();
    this._render(fresh);
    if (this._config.trend) this._loadTrend(fresh);
  }

  // 30-day daily means for the batteries that need attention, from long-term statistics (refreshed every 30 minutes)
  async _loadTrend(d) {
    const ids = [...d.exhausted, ...d.replace, ...d.watch].filter((b) => !b.binary).map((b) => b.id);
    const key = ids.join(",");
    if (!ids.length || !this._hass?.callWS || (this._trendKey === key && Date.now() - this._trendAt < 1800000)) return;
    this._trendKey = key; this._trendAt = Date.now();
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - 29);
    try {
      const r = await this._hass.callWS({ type: "recorder/statistics_during_period", start_time: start.toISOString(), period: "day", statistic_ids: ids, types: ["mean"] });
      if (this._trendKey !== key) return;  // another list of batteries was asked for in the meantime
      this._trend = {};
      for (const [id, rows] of Object.entries(r || {})) {
        const pts = rows.map((x) => ({ t: new Date(x.start).getTime(), v: x.mean })).filter((x) => Number.isFinite(x.v) && Number.isFinite(x.t));
        if (pts.length > 1) this._trend[id] = { pts, t0: start.getTime() };
      }
    } catch (e) {
      if (this._trendKey !== key) return;
      this._trend = {};
    }
    this._render();
  }
  _spark(id) {
    const tr = this._trend?.[id];
    if (!tr) return "";
    const X = (t) => Math.min(100, Math.max(0, ((t - tr.t0) / (30 * 86400000)) * 100)), Y = (v) => 20 - (Math.min(100, Math.max(0, v)) / 100) * 18;
    const path = tr.pts.map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`).join("");
    return `<svg class="spark" viewBox="0 0 100 22" preserveAspectRatio="none" role="img" aria-label="${esc(this._lang().s.trend)}"><path d="${path}"/></svg>`;
  }

  // the name of the group a battery belongs to (area, your own group, or the automatic category)
  _group(b) {
    const { s } = this._lang();
    if (this._config.group_by === "area") return b.area || s.categories.noArea;
    return b.group ? b.group.g : s.categories[b.category];
  }

  // the current reading, when it is 10 points or more away from the stable level the battery is judged on
  _nowText(b) { return b.value !== null && b.now > 0 && Math.abs(b.now - b.value) >= 10 ? ` · ${this._lang().s.now(this._fmt(b.now))}` : ""; }

  _tile(b, color, cls) {
    const { s } = this._lang(), [c, t] = COLORS[color];
    const value = b.exhausted || b.flat ? esc(s.empty) : b.value !== null ? `${this._fmt(b.value)}<small>%</small>` : b.lowFlag || b.flagged ? esc(s.low) : "—";
    const quiet = b.binary ? b.deadBinary : b.value === null;
    let detail = b.exhausted ? s.exhausted(this._ago(b.silentSince), b.before) : b.flat ? s.changed(this._ago(b.silentSince)) : quiet ? s.silent(this._ago(b.silentSince ?? b.st.last_changed)) : s.changed(this._ago(b.st.last_changed));
    detail += this._nowText(b);
    const cat = this._group(b);
    const icon = b.exhausted ? "mdi:battery-off-outline" : b.value === null && !b.lowFlag && !b.flagged && !b.flat ? "mdi:battery-unknown" : b.lowFlag || b.flagged || b.flat || b.value < this._config.critical ? "mdi:battery-alert-variant-outline" : "mdi:battery-50";
    return `<div class="tile ${cls}" style="--c:${c};--t:${t}" data-entity="${esc(b.id)}" title="${esc(b.id)}" role="button" tabindex="0">
      <div class="row"><ha-icon icon="${icon}"></ha-icon><span class="name">${esc(b.name)}</span></div>
      <div class="value">${value}</div>
      ${b.value !== null ? `<div class="bar"><i style="width:${Math.max(2, Math.min(100, b.value))}%"></i></div>` : ""}
      ${cls !== "dim" ? this._spark(b.id) : ""}
      <div class="detail">${this._config.group_by === "none" ? "" : `${esc(cat)} · `}${esc(detail)}</div></div>`;
  }

  _chip(b) {
    const ok = COLORS.green;
    const v = b.binary ? "" : ` <b>${this._fmt(b.value)}%</b>${esc(this._nowText(b))}`;
    return `<span class="chip dim" style="--c:${ok[0]};--t:${ok[1]}" data-entity="${esc(b.id)}" title="${esc(b.id)}" role="button" tabindex="0"><ha-icon icon="mdi:battery-high"></ha-icon>${esc(b.name)}${v}</span>`;
  }

  _mobileChip(b) {
    const { s } = this._lang(), c = this._config;
    const charging = ["charging", "full"].includes(b.charge);
    const bad = b.value !== null && b.value < c.critical && !charging;
    const [k, t] = bad ? COLORS.red : COLORS.blue;
    const text = { charging: s.charging, full: s.full, discharging: s.discharging, not_charging: s.notCharging }[b.charge] || "";
    return `<span class="chip ${bad ? "full" : "dim"}" style="--c:${k};--t:${t}" data-entity="${esc(b.id)}" title="${esc(b.id)}" role="button" tabindex="0">
      <ha-icon icon="${charging ? "mdi:battery-charging" : "mdi:cellphone"}"></ha-icon>${esc(b.name)} <b>${b.value === null ? "—" : this._fmt(b.value) + "%"}</b>${text ? " · " + esc(text) : ""}</span>`;
  }

  _render(d) {
    if (!this.shadowRoot || !this._config || !this._hass) return;
    d = d || this._data();
    const c = this._config, { s } = this._lang();
    const names = (list) => this._list(list.map((b) => b.name));
    let banner;
    if (d.replace.length || d.exhausted.length) banner = ["red", "mdi:battery-alert-variant-outline", s.replace(names([...d.exhausted, ...d.replace])), s.summaryBad(d.replace.length, d.watch.length, d.dead.length, d.ok.length, d.exhausted.length)];
    else if (d.watch.length) banner = ["amber", "mdi:battery-50", s.watch(names(d.watch)), s.summaryWatch(c.critical, d.dead.length, d.ok.length)];
    else banner = [null, "mdi:battery-check", d.dead.length && !d.ok.length ? s.groupDead : s.allGood(c.low, d.dead.length), s.summaryGood(d.ok.length, d.dead.length)];
    const [bc, bi, bt, bs] = banner;

    let okHtml = "";
    if (c.show_ok && d.ok.length) {
      if (c.group_by === "none") okHtml = `<div class="group">${esc(s.groupOk(c.low))}</div><div class="chips">${d.ok.map((b) => this._chip(b)).join("")}</div>`;
      else {
        const groups = Object.create(null);
        for (const b of d.ok) {
          const g = this._group(b);
          (groups[g] = groups[g] || []).push(b);
        }
        const last = [s.categories.other, s.categories.noArea];
        // your own groups first, in the order written in the config; then the automatic ones; "Other" last
        const pos = (g) => { const b = groups[g].find((x) => x.group && x.group.g === g && c.group_by !== "area"); return b ? b.group.i : Infinity; };
        okHtml = Object.entries(groups).sort((a, b) => pos(a[0]) - pos(b[0]) || last.includes(a[0]) - last.includes(b[0]) || b[1].length - a[1].length || a[0].localeCompare(b[0]))
          .map(([g, list]) => `<div class="group">${esc(s.groupOk(c.low))} · ${esc(g)}</div><div class="chips">${list.map((b) => this._chip(b)).join("")}</div>`).join("");
      }
    }

    let notifyHtml = "";
    if (c.notify_entity) {
      const n = this._hass.states?.[c.notify_entity];
      const label = c.notify_text ?? s.notify;
      notifyHtml = `<div class="foot notify"${n ? ` data-entity="${esc(c.notify_entity)}" role="button" tabindex="0"` : ""}>${esc(label)}: ${esc(n ? (n.state === "on" ? s.notifyOn : s.notifyOff) : s.notifyMissing)}.</div>`;
    }
    const fixedCount = d.all.length - d.mobile.length;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card>
      <div class="head"><h2>${esc(c.title ?? s.title)}</h2><span class="note">${esc(s.head(fixedCount, d.mobile.length))}</span></div>
      ${d.all.length ? `<div class="banner ${bc ? "" : "calm"}" ${bc ? `style="--ac:${COLORS[bc][0]};--at:${COLORS[bc][1]}"` : ""}>
        <ha-icon icon="${bi}"></ha-icon><div><b>${esc(bt)}</b><span>${esc(bs)}</span></div></div>` : `<div class="banner calm"><ha-icon icon="mdi:battery-unknown"></ha-icon><div><b>${esc(s.none)}</b></div></div>`}
      ${d.exhausted.length ? `<div class="group">${esc(s.groupExhausted)}</div><div class="tiles">${d.exhausted.map((b) => this._tile(b, "red", "full")).join("")}</div>` : ""}
      ${d.replace.length ? `<div class="group">${esc(s.groupReplace(d.replace.some((b) => b.flagged || b.lowFlag) ? null : c.critical))}</div><div class="tiles">${d.replace.map((b) => this._tile(b, "red", "full")).join("")}</div>` : ""}
      ${d.watch.length ? `<div class="group">${esc(s.groupWatch(c.critical, c.low))}</div><div class="tiles">${d.watch.map((b) => this._tile(b, "amber", "")).join("")}</div>` : ""}
      ${d.dead.length ? `<div class="group">${esc(s.groupDead)}</div><div class="tiles">${d.dead.map((b) => this._tile(b, "grey", "dim")).join("")}</div>` : ""}
      ${okHtml}
      ${c.show_mobile && d.mobile.length ? `<div class="group">${esc(s.groupMobile)}</div><div class="chips">${d.mobile.map((b) => this._mobileChip(b)).join("")}</div>` : ""}
      ${d.all.length ? `<div class="foot">${esc(s.footer)}</div>` : ""}
      ${notifyHtml}
    </ha-card>`;
    this.shadowRoot.querySelectorAll("[data-entity]").forEach((el) => {
      const open = () => this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: el.dataset.entity } }));
      el.addEventListener("click", open);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  }
}

const STYLE = `
  :host { display: block; container: bcc / inline-size; }
  ha-card { display: block; padding: 16px; }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
  .head h2 { margin: 0; font-size: 1rem; font-weight: 600; }
  .head .note { font-size: .78rem; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
  .banner { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 14px; margin-bottom: 14px; background: var(--ac); color: var(--at); }
  .banner.calm { background: color-mix(in srgb, var(--secondary-text-color) 8%, transparent); color: inherit;
    border: 1px solid color-mix(in srgb, var(--secondary-text-color) 20%, transparent); }
  .banner ha-icon { --mdc-icon-size: 28px; flex: none; }
  .banner.calm ha-icon { color: var(--secondary-text-color); }
  .banner b { display: block; font-size: 1.08rem; line-height: 1.25; text-wrap: balance; overflow-wrap: anywhere; }
  .banner span { display: block; font-size: .84rem; opacity: .88; margin-top: 2px; }
  .banner.calm span { color: var(--secondary-text-color); opacity: 1; }
  .group { margin: 14px 0 6px; font-size: .7rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--secondary-text-color); }
  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
  .tile { --c: #6b7078; --t: #fff; display: flex; flex-direction: column; gap: 3px; padding: 10px 10px 9px; border-radius: 14px; min-width: 0;
    cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent;
    background: color-mix(in srgb, var(--c) 22%, var(--ha-card-background, var(--card-background-color, #1f2125)));
    border: 1px solid color-mix(in srgb, var(--c) 55%, transparent); }
  .tile.dim { opacity: .5; }
  .tile.full { background: var(--c); color: var(--t); border: 2px solid var(--c); box-shadow: 0 0 16px color-mix(in srgb, var(--c) 50%, transparent); }
  .tile .row { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .tile ha-icon { --mdc-icon-size: 20px; color: var(--c); flex: none; }
  .tile.full ha-icon { color: var(--t); }
  .tile .name { font-size: .78rem; font-weight: 600; line-height: 1.2; min-width: 0; overflow-wrap: anywhere; }
  .tile .value { font-size: 1.35rem; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .tile .value small { font-size: .75rem; font-weight: 600; opacity: .8; margin-left: 2px; }
  .tile .detail { font-size: .7rem; opacity: .85; line-height: 1.3; overflow-wrap: anywhere; }
  .tile:not(.full) .detail { color: var(--secondary-text-color); opacity: 1; }
  .bar { height: 5px; border-radius: 3px; background: color-mix(in srgb, currentColor 18%, transparent); overflow: hidden; margin-top: 2px; }
  .bar i { display: block; height: 100%; background: var(--c); border-radius: 3px; }
  .tile.full .bar i { background: var(--t); }
  svg.spark { width: 100%; height: 22px; display: block; margin-top: 2px; overflow: visible; }
  svg.spark path { fill: none; stroke: var(--c); stroke-width: 1.6; vector-effect: non-scaling-stroke; }
  .tile.full svg.spark path { stroke: var(--t); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { --c: #6b7078; --t: #fff; display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px 4px 8px; border-radius: 999px;
    font-size: .76rem; cursor: pointer; font-variant-numeric: tabular-nums; max-width: 100%; box-sizing: border-box; overflow-wrap: anywhere;
    background: color-mix(in srgb, var(--c) 20%, transparent); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); }
  .chip ha-icon { --mdc-icon-size: 16px; color: var(--c); flex: none; }
  .chip.dim { opacity: .6; }
  .chip.full { background: var(--c); color: var(--t); border-color: var(--c); font-weight: 600; }
  .chip.full ha-icon { color: var(--t); }
  .chip b { font-weight: 700; white-space: nowrap; }
  .foot.notify[data-entity] { cursor: pointer; }
  .foot + .foot { margin-top: 4px; }
  .foot { margin-top: 12px; font-size: .72rem; color: var(--secondary-text-color); }
  @container bcc (max-width: 420px) {
    ha-card { padding: 12px; }
    .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
    .tile { padding: 8px 8px 7px; }
    .tile .value { font-size: 1.15rem; }
  }
`;

if (!customElements.get("battery-check-card")) customElements.define("battery-check-card", BatteryCheckCard);
window.customCards = window.customCards || [];
if (!window.customCards.some((x) => x.type === "battery-check-card")) {
  window.customCards.push({ type: "battery-check-card", name: "Battery Check Card", preview: true,
    description: "Finds every battery in your home and shows which ones to replace now." });
}
console.info(`%c BATTERY-CHECK-CARD %c ${VERSION} `, "color:#fff;background:#d6453d;font-weight:700", "color:#d6453d;background:#fff");
