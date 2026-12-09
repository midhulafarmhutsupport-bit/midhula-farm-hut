// Runs before `next build`: lists the photos in /public so the site and admin panel know them without reading files at request time.
import fs from "node:fs";
import path from "node:path";
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const pub = path.join(process.cwd(), "public");
const list = (d) => (fs.existsSync(path.join(pub, d)) ? fs.readdirSync(path.join(pub, d)) : []);
const photos = {};
for (const f of list("photos")) { const m = f.match(/^(.*?)(-left)?\.(png|webp|avif)$/i); if (m) photos[slugify(m[1])] = { src: "/photos/" + f, left: !!m[2] }; }
const tmp = {};
for (const f of list("gallery")) { const m = f.match(/^(.*)-(\d+)\.(jpe?g|png|webp|avif)$/i); if (m) (tmp[slugify(m[1])] ||= []).push({ n: +m[2], src: "/gallery/" + f }); }
const gallery = {};
for (const k of Object.keys(tmp)) gallery[k] = tmp[k].sort((a, b) => a.n - b.n).map((x) => x.src); // every gallery photo; the site decides when to show a gallery
let backdrop = null;
for (const n of ["tank-bg.jpg", "tank-bg.jpeg", "tank-bg.webp", "tank-bg.png"]) if (fs.existsSync(path.join(pub, n))) { backdrop = "/" + n; break; }
fs.mkdirSync("lib", { recursive: true });
fs.writeFileSync("lib/manifest.generated.json", JSON.stringify({ photos, gallery, backdrop }, null, 1));
console.log("manifest:", Object.keys(photos).length, "photos,", Object.keys(gallery).length, "galleries");
