// Makes the 3D models in public/models much smaller, so the landing page
// loads fast. Run it with:  node scripts/compress-models.mjs
//
// It reads the untouched models from models-original/ (if a model's
// textures were already shrunk, from models-original/textures-shrunk/) and
// writes the small versions to public/models/. Per model it:
//   - removes duplicate / unused data and merges identical vertices
//   - simplifies the mesh: fewer triangles where you can't see the difference
//     (how much is set per model below)
//   - compresses the geometry with meshopt (three.js / drei decode it
//     automatically, nothing else to install)
// Textures are not touched here (they were shrunk to 1024px, the necklace to 2048px).
import { existsSync, statSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, weld, simplify, meshopt } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

// ratio = share of triangles to aim for, error = how far the shape may move
// (as a share of the model's size). Smaller error = closer to the original.
const MODELS = {
  cork: { ratio: 0.15, error: 0.002 },
  keychain: { ratio: 0.5, error: 0.0005 }, // the necklace is big on screen: keep it detailed
  artifact: { ratio: 0.35, error: 0.001 },
  raptor: { ratio: 0.3, error: 0.001 },
  eyeball: { ratio: 0.25, error: 0.001 },
  sunscreen: null, // already light: only compress
};

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

const only = process.argv[2]; // optional: one model name
for (const [name, s] of Object.entries(MODELS)) {
  if (only && only !== name) continue;
  const shrunk = `models-original/textures-shrunk/${name}.glb`;
  const src = existsSync(shrunk) ? shrunk : `models-original/${name}.glb`;
  const out = `public/models/${name}.glb`;
  const doc = await io.read(src);
  const steps = [dedup(), prune(), weld()];
  if (s) steps.push(simplify({ simplifier: MeshoptSimplifier, ratio: s.ratio, error: s.error }));
  steps.push(meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  await doc.transform(...steps);
  await io.write(out, doc);
  const before = statSync(`models-original/${name}.glb`).size;
  const after = statSync(out).size;
  console.log(`${name}.glb: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(2)} MB`);
}
