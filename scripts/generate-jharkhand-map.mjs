import fs from "node:fs";
import path from "node:path";

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) throw new Error("Usage: node scripts/generate-jharkhand-map.mjs <input.geojson> <output.ts>");

const requestedDistricts = new Map([
  ["Ranchi", "Ranchi"], ["Bokaro", "Bokaro"], ["Dhanbad", "Dhanbad"],
  ["East Singhbhum", "Purbi Singhbhum"], ["West Singhbhum", "Pashchimi Singhbhum"],
  ["Seraikela-Kharsawan", "Saraikela-Kharsawan"], ["Hazaribagh", "Hazaribagh"],
  ["Ramgarh", "Ramgarh"], ["Giridih", "Giridih"], ["Koderma", "Kodarma"],
  ["Deoghar", "Deoghar"], ["Dumka", "Dumka"], ["Jamtara", "Jamtara"],
  ["Godda", "Godda"], ["Pakur", "Pakur"], ["Sahibganj", "Sahibganj"],
  ["Palamu", "Palamu"], ["Garhwa", "Garhwa"], ["Latehar", "Latehar"],
  ["Chatra", "Chatra"], ["Lohardaga", "Lohardaga"], ["Gumla", "Gumla"],
  ["Khunti", "Khunti"], ["Simdega", "Simdega"],
]);

const featureCollection = JSON.parse(fs.readFileSync(inputPath, "utf8"));
const features = [...requestedDistricts].map(([district, sourceName]) => {
  const feature = featureCollection.features.find(item => item.properties?.shapeName === sourceName);
  if (!feature) throw new Error(`Missing district geometry: ${sourceName}`);
  return { district, geometry: feature.geometry };
});

const points = [];
const visitCoordinates = coordinates => {
  if (typeof coordinates[0] === "number") points.push(coordinates);
  else coordinates.forEach(visitCoordinates);
};
features.forEach(feature => visitCoordinates(feature.geometry.coordinates));
const [minLon, maxLon] = [Math.min(...points.map(point => point[0])), Math.max(...points.map(point => point[0]))];
const [minLat, maxLat] = [Math.min(...points.map(point => point[1])), Math.max(...points.map(point => point[1]))];
const mapWidth = 1000;
const mapHeight = 620;
const padding = 54;
const scale = Math.min((mapWidth - padding * 2) / (maxLon - minLon), (mapHeight - padding * 2) / (maxLat - minLat));
const offsetX = (mapWidth - (maxLon - minLon) * scale) / 2;
const offsetY = (mapHeight - (maxLat - minLat) * scale) / 2;
const project = ([lon, lat]) => [Number((offsetX + (lon - minLon) * scale).toFixed(2)), Number((offsetY + (maxLat - lat) * scale).toFixed(2))];
const ringPath = ring => ring.map((point, index) => `${index ? "L" : "M"}${project(point).join(" ")}`).join(" ") + " Z";
const geometryPath = geometry => geometry.type === "Polygon"
  ? geometry.coordinates.map(ringPath).join(" ")
  : geometry.coordinates.flatMap(polygon => polygon.map(ringPath)).join(" ");
const geometryPoints = geometry => {
  const collected = [];
  const walk = coordinates => typeof coordinates[0] === "number" ? collected.push(project(coordinates)) : coordinates.forEach(walk);
  walk(geometry.coordinates);
  return collected;
};

const districts = features.map(({ district, geometry }) => {
  const districtPoints = geometryPoints(geometry);
  const cx = districtPoints.reduce((sum, point) => sum + point[0], 0) / districtPoints.length;
  const cy = districtPoints.reduce((sum, point) => sum + point[1], 0) / districtPoints.length;
  return { district, path: geometryPath(geometry), x: Number(cx.toFixed(2)), y: Number(cy.toFixed(2)) };
});

const output = `/* Generated from geoBoundaries IND ADM2 (2021), source: Pathways Data / lgdirectory.gov.in.\n * License: ODbL 1.0. Geometry is bundled locally; no runtime map API is used. */\n\nexport type JharkhandDistrict = { district: string; path: string; x: number; y: number };\n\nexport const jharkhandDistricts: JharkhandDistrict[] = ${JSON.stringify(districts)};\n\nexport const jharkhandPositions = Object.fromEntries(jharkhandDistricts.map(({ district, x, y }) => [district, { x, y }]));\n`;
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, output);
