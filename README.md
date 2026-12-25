# Home Assistant Blueprints

Personal collection of Home Assistant automation blueprints. Built for my own setup, but feel free to use them if they fit yours.

> **Note:** UI labels and field descriptions inside the blueprints are written in Polish. This README and the blueprint identifiers are in English. If you'd like them in your own language, feel free to fork the repo and translate.

---

## Blueprints

### Fan Cooling – Presence & Sleep

Controls a fan (or any switch) based on indoor temperature, occupancy, and a sleep mode flag.

The fan turns on when indoor temperature reaches the configured threshold, someone is home, and sleep mode is off. It automatically shuts off after a configurable window past sunset, and stays off overnight.

#### Manual override

When the fan is turned on manually (via UI or physical switch) while the automation would keep it off, the blueprint detects this automatically:

- **First manual press** — fan stays on for a configurable timeout (default 10 min), then turns off.
- **Second manual press** (within the reset window) — fan stays on indefinitely.
- **Sleep mode** always cancels the manual override, regardless of how many times the fan was pressed.
- After the reset window (default 1 h), the counter resets and the automation resumes normal UV/temp control.

Two helper entities are required — create them once in **Settings → Devices & Services → Helpers**:

| Helper | Type | Settings |
|--------|------|----------|
| `input_boolean.fan_manual_override` | Toggle | Name: "Fan Manual Override" |
| `input_number.fan_manual_press_count` | Number | Name: "Fan Manual Press Count", min 0, max 10, step 1 |

#### Inputs

| Section | Input | Description |
|---------|-------|-------------|
| Entities | Temperature sensor | Indoor temperature sensor (°C, device_class: temperature) |
| Entities | Occupancy / Presence | `input_boolean` or `binary_sensor` that is `on` when home |
| Entities | Sleep mode | `input_boolean` or `binary_sensor` that is `on` during sleep |
| Entities | Fan switch | Switch entity controlling the fan's power |
| Thresholds | Temperature threshold | Temperature to activate the fan (default 23 °C) |
| Schedule | Active window after sunset | Hours past sunset the automation stays active (default 2 h) |
| Manual override | Manual override flag | `input_boolean.fan_manual_override` helper |
| Manual override | Manual press counter | `input_number.fan_manual_press_count` helper |
| Manual override | First press timeout | Minutes before fan turns off after first manual press (default 10) |
| Manual override | Counter reset window | Hours before the press counter resets (default 1 h) |

#### Requirements

- Home Assistant **2024.6+** (blueprint `section` inputs)
- Two helper entities for manual override tracking (see Manual override section above)

#### Import

[![Import Blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fraw.githubusercontent.com%2FNatanE6%2FBluprints%2Fmain%2Ffan_cooling_presence.yaml)

Or manually: **Settings → Automations → Blueprints → Import Blueprint** and paste:

```
https://raw.githubusercontent.com/NatanE6/Bluprints/main/fan_cooling_presence.yaml
```

---

### Aqara H2 EU WS-K07D (Zigbee2MQTT)

Controls lights from an **Aqara H2 EU** wall switch paired with Zigbee2MQTT. Zigbee2MQTT may list the switch as **WS-K07E**; both model numbers are supported.

#### Setup

1. **Pick the switch** from the list. If yours is not listed, leave the field empty and enter its MQTT topic (`zigbee2mqtt/NAME/action`).
2. **Open a button section and choose what it does.** The form then shows only the settings that choice needs.

There are four buttons to set up: top click, bottom click, bottom double click and bottom hold.

#### What a button can do

| Choice | Settings shown | Result |
|--------|----------------|--------|
| **Nothing** | – | Ignores the button |
| **Turn lights on / off** | Lights | Toggles the lights |
| **Set white** | Lights, white, shared group | Warm, neutral (4000 K), cool (5800 K) or your own temperature. Warm is the warmest white your bulbs support |
| **Set color** | Lights, color, shared group | Sets the color |
| **Change brightness** | Lights, shared group | Steps through 20% → 60% → 100% |
| **Custom action** | Action | Runs any Home Assistant action |

#### Lights that were off stay off

Changing the white, color or brightness also reaches lights that are off. They come on for one second to take the new setting, then turn off again. Lights that were on stay on.

#### Shared group: change several lamps at once

If a button controls two or more lights, each gets its own command and they change one after another. To change them together:

1. Create a group in Zigbee2MQTT with exactly the same bulbs.
2. Keep the separate lights under **Lights** (`Światła`), so the blueprint knows which ones were off.
3. Select the group under **Shared group** (`Wspólna grupa`).

For **Turn lights on / off**, select the group directly under **Lights**.

#### Zigbee2MQTT extension: plain turn-on

*Optional. Only for bulbs that Zigbee2MQTT lists as model `TS0505B_1` (Tuya, some Lidl).*

For these bulbs, Zigbee2MQTT adds a remembered brightness to every plain "on" command. When you turn on a group, all its bulbs end up at the same brightness, even if they were set differently before. The extension [`wlacz_bez_jasnosci.mjs`](./zigbee2mqtt/wlacz_bez_jasnosci.mjs) sends a plain "on" instead, so each bulb returns to its own brightness.

A blueprint cannot install it for you:

1. Copy the file to `external_extensions/` in your Zigbee2MQTT data folder. Create the folder if it does not exist.
2. Restart Zigbee2MQTT.
3. Check the log for `wlacz_bez_jasnosci: aktywne dla N zarowek TS0505B_1`, where N is the number of bulbs it covers.

To remove it, delete the file and restart. Tested with Zigbee2MQTT 2.14.4.

#### Requirements

- Home Assistant **2026.11+**, needed to show and hide settings. On an older version, use the [previous version](https://github.com/NatanE6/Bluprints/blob/964b75a32d6e213c89e4cbc63d6593092a65924d/Aqara_H2_EU_WS-K07D.yaml) of the blueprint.
- **Zigbee2MQTT** with the switch paired. Picking the switch from the list needs the default `zigbee2mqtt` base topic and a switch name without `/`; otherwise enter the topic by hand.

#### Updating from the previous version

Re-import the blueprint. Existing automations keep working, because no setting was renamed. Picking the switch from the list and the shared group are new and optional.

#### Import

[![Import Blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fraw.githubusercontent.com%2FNatanE6%2FBluprints%2Fmain%2FAqara_H2_EU_WS-K07D.yaml)

Or manually: **Settings → Automations → Blueprints → Import Blueprint** and paste:

```
https://raw.githubusercontent.com/NatanE6/Bluprints/main/Aqara_H2_EU_WS-K07D.yaml
```

---

## License

Released under **The Unlicense** — do whatever you want with it.

For the full text, see [LICENSE](./LICENSE).
