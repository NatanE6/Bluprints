// Zarowki TS0505B_1: konwerter Z2M do kazdego "ON" bez jasnosci doklada jasnosc zapamietana dla encji,
// do ktorej poszla komenda. Przy grupie wyrownuje to wszystkie lampy, a po komendzie przez inna grupe
// przywraca nieaktualna wartosc. Tu takie "ON" idzie jako czyste genOnOff.on - zarowka sama pamieta swoja jasnosc.
// Wyjatek: po OFF z przejsciem (transition) poziom w zarowce jest nadpisany, wtedy dziala oryginalny konwerter.
const NAZWA = 'TS0505B_1';

export default class WlaczBezJasnosci {
    constructor(zigbee, mqtt, state, publishEntityState, eventBus, enableDisableExtension, restartCallback, addExtension, settings, logger) {
        this.zigbee = zigbee;
        this.eventBus = eventBus;
        this.logger = logger;
        this.podmienione = new Map(); // definicja -> oryginalna lista toZigbee
        this.nowe = new Map(); // oryginalny konwerter -> opakowany
        this.poPrzejsciu = new Set(); // adresy zarowek zgaszonych z transition
    }

    async start() {
        this.podmien();
        this.eventBus.onDeviceInterview(this, (d) => {
            if (d.status === 'successful') this.podmien();
        });
    }

    async stop() {
        this.eventBus.removeListeners(this);
        for (const [def, org] of this.podmienione) def.toZigbee = org;
        this.podmienione.clear();
    }

    podmien() {
        let n = 0;
        for (const device of this.zigbee.devicesIterator()) {
            const def = device.definition;
            if (!def || def.model !== NAZWA) continue;
            n++;
            if (this.podmienione.has(def)) continue;
            this.podmienione.set(def, def.toZigbee);
            def.toZigbee = def.toZigbee.map((c) => (c.key?.includes('state') && c.key.includes('brightness') && c.convertSet ? this.opakuj(c) : c));
        }
        this.logger.info(`wlacz_bez_jasnosci: aktywne dla ${n} zarowek ${NAZWA}`);
    }

    opakuj(org) {
        if (!this.nowe.has(org)) {
            this.nowe.set(org, {
                ...org,
                convertSet: async (entity, key, value, meta) => {
                    const m = meta.message;
                    const stan = typeof m.state === 'string' ? m.state.toLowerCase() : undefined;
                    const adresy = entity.members ? entity.members.map((e) => e.deviceIeeeAddress) : [entity.deviceIeeeAddress];
                    const przejscie = m.transition ?? meta.options?.transition;
                    const samoOn = stan === 'on' && [m.brightness, m.brightness_percent, m.on_time, m.off_wait_time].every((x) => x == null) && !przejscie;
                    if (samoOn && !adresy.some((a) => this.poPrzejsciu.has(a))) {
                        await entity.command('genOnOff', 'on', {}, {});
                        return {state: {state: 'ON'}};
                    }
                    const wynik = await org.convertSet(entity, key, value, meta);
                    if ((stan === 'off' && przejscie) || Number(m.brightness) === 0) for (const a of adresy) this.poPrzejsciu.add(a);
                    else if (stan === 'on' || m.brightness != null) for (const a of adresy) this.poPrzejsciu.delete(a);
                    return wynik;
                },
            });
        }
        return this.nowe.get(org);
    }
}
