// Converts the US Census state boundaries shipped in `us-atlas` to GeoJSON with postal codes.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { feature } from "topojson-client";

const FIPS = { "01":"AL","02":"AK","04":"AZ","05":"AR","06":"CA","08":"CO","09":"CT","10":"DE","11":"DC","12":"FL","13":"GA","15":"HI","16":"ID","17":"IL","18":"IN","19":"IA","20":"KS","21":"KY","22":"LA","23":"ME","24":"MD","25":"MA","26":"MI","27":"MN","28":"MS","29":"MO","30":"MT","31":"NE","32":"NV","33":"NH","34":"NJ","35":"NM","36":"NY","37":"NC","38":"ND","39":"OH","40":"OK","41":"OR","42":"PA","44":"RI","45":"SC","46":"SD","47":"TN","48":"TX","49":"UT","50":"VT","51":"VA","53":"WA","54":"WV","55":"WI","56":"WY" };
const topo = JSON.parse(readFileSync(new URL("../node_modules/us-atlas/states-10m.json", import.meta.url)));
const geo = feature(topo, topo.objects.states);
geo.features = geo.features.filter((f) => FIPS[f.id]).map((f) => ({ ...f, id: Number(f.id), properties: { abbr: FIPS[f.id], name: f.properties.name } }));
const round = (c) => (typeof c[0] === "number" ? [Math.round(c[0] * 1000) / 1000, Math.round(c[1] * 1000) / 1000] : c.map(round));
geo.features.forEach((f) => (f.geometry.coordinates = round(f.geometry.coordinates)));
mkdirSync(new URL("../public/data/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/data/us-states.json", import.meta.url), JSON.stringify(geo));
console.log(`wrote ${geo.features.length} states`);
