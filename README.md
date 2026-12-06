# Battery Check Card

A Home Assistant dashboard card that finds every battery in your home by itself and answers one question at a glance:
**which batteries do I replace now?**

![Battery Check Card](images/example-dark.png)

- A banner on top: *Replace batteries: Bedside remote, Kitchen thermometer…*, red when something needs doing, calm
  when everything is fine.
- **Replace** (below 20%) in full red, **keep an eye on** (20–50%) in amber, **not responding** dimmed grey, each with the
  level, a bar, the 30-day trend and when it last changed.
- Batteries that are fine shrink to small green chips, grouped by what the device does (or by area).
- Phones, watches and trackers apart, with their charging state.
- No configuration needed. No animations, works at phone width, follows your light or dark theme.

| Grouped by area, light theme | On a phone |
|---|---|
| ![Light theme, grouped by area](images/example-light.png) | ![Phone width](images/example-phone.png) |

## Requirements

- Home Assistant 2024.8 or newer.
- Battery entities with `device_class: battery`, which is what almost every integration (Zigbee2MQTT, ZHA, Matter,
  Bluetooth, the Companion app…) already provides.

## Installation

### Marketplace (Home Assistant 2026.11 and newer)

Open **Settings → Marketplace**, search for **Battery Check Card** and install it. Reload the page in the browser afterwards.
If the card does not show up in the search, add it by link instead: choose **Add from link** and paste
`https://github.com/AldebaranPrimo/battery-check-card`.

### HACS (before 2026.11)

In HACS, search for **Battery Check Card** and download it. Alternatively, HACS → three dots → **Custom repositories** → add
`https://github.com/AldebaranPrimo/battery-check-card` with type **Dashboard**, then download **Battery Check Card**.

### Manual

Copy `battery-check-card_2.js` to `/config/www/`, then add a dashboard resource (Settings → Dashboards → three dots →
Resources) with URL `/local/battery-check-card_2.js` and type **JavaScript module**.

## Configuration

```yaml
type: custom:battery-check-card
```

That is all most homes need. A fuller example:

```yaml
type: custom:battery-check-card
title: Sensor batteries
critical: 15
low: 40
group_by: area
exclude:
  - sensor.old_remote_battery
  - sensor.test_*            # * matches anything
mobile:
  - sensor.e_bike_battery    # show it with the phones and trackers
names:
  sensor.th_a4c1_battery: Kitchen thermometer
name_prefix:
  - M_
  - Zigbee_
name_suffix:
  - battery level
  - battery
```

| Option | Default | Description |
|---|---|---|
| `title` | *Batteries*, translated | Card title. |
| `critical` | `20` | Below this percentage a battery is in **Replace** (0-100, lower than `low`). |
| `low` | `50` | Below this percentage (and from `critical` up) a battery is in **Keep an eye on** (0-100). |
| `group_by` | `category` | How fine batteries are grouped: `category`, `area` or `none`. |
| `exclude` | none | Entity ids to leave out; `*` is a wildcard. |
| `include` | none | Extra percentage sensors to treat as batteries even without `device_class: battery`. |
| `mobile` | none | Entity ids to show with phones, watches and trackers. |
| `categories` | none | Your own groups: a map of group name to a list of entity ids. They win over the automatic category (and are used for the tile label and the *Fine* chips); they are listed first, in the order you write them, then the automatic groups, *Other* last. Ignored with `group_by: area`. |
| `notify_entity` | none | An automation (or any entity) that sends your low-battery notification. A line at the bottom shows whether it is on, off or not found, and updates when it changes. |
| `notify_text` | *Low-battery notification*, translated | Label of that line, e.g. `Daily notification for batteries under 2%`. |
| `names` | none | Map of entity id to the name shown on the card. |
| `name_prefix` | `M_` | Prefix or list of prefixes (case-insensitive, plus any following spaces) stripped from the start of battery names and fallback device names. Set to `""` or `[]` to disable. |
| `name_suffix` | Language defaults | Suffix or list of suffixes (case-insensitive) stripped from the end of battery names. When omitted, uses the active language's `nameSuffixes` together with the English defaults (`battery level`, `battery low`, `battery`). Set to `""` or `[]` to disable. |
| `show_ok` | `true` | Show the chips of the batteries that are fine. |
| `show_mobile` | `true` | Show phones, watches and trackers. |
| `show_storage` | `false` | Show big batteries such as home or vehicle storage (see below). |
| `trend` | `true` | 30-day trend line on the batteries that need attention. |
| `language` | Home Assistant language | `en` or `cs`; other languages fall back to English. |

## How the card decides

- **Batteries**: every `sensor` with `device_class: battery` (a percentage) and every `binary_sensor` with
  `device_class: battery` (on = low). A low-battery binary sensor gets a tile of its own only when its device has no
  percentage sensor. When the device has both and the binary sensor says the battery is low, the percentage tile goes in
  **Replace** whatever its value.
- **Not responding**: the state is `unavailable` or `unknown`; the tile says "not responding" with the time it became unavailable.
- **Names**: the friendly name (or `names:` entry) with any matching `name_prefix` (default `M_`) stripped from the
  start and any matching `name_suffix` stripped from the end (by default the active language's battery suffixes plus
  English "Battery level", "Battery low" and "Battery"; for Czech also "úroveň baterie", "stav baterie",
  "slabá baterie", "úroveň baterií", "stav baterií", "baterie" and "baterií"). If nothing is left, the device name
  (also without `name_prefix`) or entity id is used. Automatic names have their first letter capitalized. Use `names:` to
  override a specific battery.
- **Categories** come from the other entities of the same device, in this order: *Safety* (smoke, carbon monoxide, gas,
  moisture, safety, problem), *Doors and windows* (door, window, opening, garage door, lock), *Motion* (motion,
  occupancy, presence, vibration), *Climate* (temperature, humidity, pressure, CO₂, particles, VOC), *Buttons and
  remotes* (button, event and remote entities), otherwise *Other*. With `group_by: area` the entity's area is used, or its
  device's.
- **Phones, watches and trackers**: a battery whose device also has a `device_tracker`, or with a `…_battery_state`
  sensor next to its `…_battery_level` (the Companion app does this); the charging state comes from that sensor. This is
  a heuristic: use `mobile:` and `exclude:` to correct it.
- **Storage**: a battery whose device also measures current and voltage or power (home batteries, power stations,
  vehicles) is hidden unless `show_storage: true`, because its level is not about replacing anything.
- **Trend**: daily means of the last 30 days from Home Assistant's long-term statistics. A sensor without
  `state_class: measurement` has no statistics and simply shows no line.

Tap a battery to open its details.

## Translations

Texts and default `nameSuffixes` live in the `STRINGS` object at the top of `battery-check-card_2.js` (currently
English `en` and Czech `cs`). Pull requests with new languages are welcome.

## More cards

Other cards in the same style:

- [Bin Day Card](https://github.com/AldebaranPrimo/bin-day-card): which bins to put out tonight and the next collection days.
- [Appliance Energy Card](https://github.com/AldebaranPrimo/appliance-energy-card): what is running on your smart plugs, with power and energy per day.
- [Tractive Pet Card](https://github.com/AldebaranPrimo/tractive-pet-card): your pet's activity goal, collar and history from the Tractive integration.

## Licence

[MIT](LICENSE)
