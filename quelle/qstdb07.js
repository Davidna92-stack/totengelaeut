'use strict';
/* Aus dem Drehbuch 07_brief.txt
   Aus quests/db07.txt gebaut (questbau). Nicht von Hand ändern. */
{
const ORTE_db07 = {}, QB = window.QB;
window.ENGZU = Object.assign(window.ENGZU || {}, {"ma_wache":["qpal1 rs22 o d",1.04]});
NPC["ma_wache"] = { n: "Ritter", hp: 30, at: 2, stumm: 2, look: LK({ skin: SKIN[4], hair: 0x4a3828, top: 0x6a5a44, pants: 0x4a4034 }), day: [[0, null, -27.4, 107.6, "guard", -1.57]], off: () => !(!!F("brief_isolde") && (G.time > 7.5 && G.time < 18)), hi: [], top: [], bark: ["Siebzehn … achtzehn … neunzehn …","Jetzt hab ich mich verzählt.","Noch mal von vorn."], ruf: ["Siebzehn … achtzehn … neunzehn …","Jetzt hab ich mich verzählt.","Noch mal von vorn."] };
}
