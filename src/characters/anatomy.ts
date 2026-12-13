// Stylised stage proportions, in the same millimetres as the visitor rigs.
// Keep all of the faces readable on a seven-pad stage. The figures are not
// at a uniform fossil scale. See docs/dinosaur-reference.md for the sources.
function build(
  size: number,
  hip: number,
  girth: number,
  depth: number,
  neckY: number,
  neckZ: number,
  head: number,
  width: number,
  height: number,
  nose: number,
  muzzle: number,
  tail: number,
  angle: number,
  lean: number,
) {
  return { size, hip, girth, depth, neckY, neckZ, head, width, height, nose, muzzle, tail, angle, lean }
}
export const anatomy: Record<string, ReturnType<typeof build>> = {
  // Scale, hip, body radii, head position, skull scale and shape, muzzle, tail, pose.
  Tyrannosaurus: build(1.23, 236, 139, 162, 187, 119, 1.01, 1.05, 0.93, 221, 119, 324, 0.57, 0.26),
  Triceratops: build(1.11, 165, 146, 187, 111, 197, 0.96, 1, 0.94, 162, 79, 218, 0.68, 0.045),
  Velociraptor: build(0.89, 186, 89, 152, 152, 142, 0.79, 0.88, 0.81, 218, 66, 409, 0.79, 0.38),
  Stegosaurus: build(1.08, 176, 127, 205, 86, 218, 0.59, 0.92, 0.89, 173, 82, 314, 0.83, 0.13),
  Brachiosaurus: build(0.98, 202, 129, 186, 466, 175, 0.61, 0.87, 1.1, 179, 101, 235, 0.68, -0.106),
  Ankylosaurus: build(1.03, 124, 164, 207, 73, 188, 0.77, 1.15, 0.79, 159, 101, 305, 0.85, 0.04),
  Parasaurolophus: build(1.03, 204, 111, 154, 209, 131, 0.79, 0.88, 0.95, 213, 104, 320, 0.69, 0.2),
  Spinosaurus: build(1.05, 148, 113, 194, 136, 183, 0.78, 0.83, 0.82, 297, 62, 374, 0.93, 0.12),
  Allosaurus: build(1.06, 228, 117, 157, 176, 130, 0.91, 0.95, 0.91, 203, 107, 344, 0.71, 0.31),
  Pachycephalosaurus: build(0.95, 190, 101, 133, 166, 104, 0.87, 0.93, 0.92, 149, 79, 264, 0.54, 0.19),
  Diplodocus: build(0.96, 166, 115, 184, 215, 365, 0.57, 0.89, 0.82, 195, 94, 485, 0.58, 0.03),
  Carnotaurus: build(1.04, 250, 112, 162, 152, 112, 0.96, 0.83, 1.09, 136, 108, 311, 0.6, 0.3),
  Dilophosaurus: build(0.98, 208, 98, 142, 206, 138, 0.81, 0.83, 0.93, 220, 86, 329, 0.7, 0.24),
  Iguanodon: build(1.03, 212, 133, 177, 149, 159, 0.81, 0.98, 0.96, 202, 91, 344, 0.75, 0.27),
  Styracosaurus: build(0.99, 148, 143, 178, 91, 196, 0.91, 1, 0.9, 162, 75, 217, 0.76, 0.04),
  Therizinosaurus: build(1.02, 218, 134, 135, 325, 100, 0.65, 0.9, 0.92, 154, 71, 237, 0.51, 0.015),
  Kentrosaurus: build(0.92, 165, 115, 183, 68, 213, 0.6, 0.85, 0.88, 189, 77, 339, 0.86, 0.12),
  Corythosaurus: build(1.0, 198, 124, 165, 185, 137, 0.81, 0.94, 0.94, 202, 105, 307, 0.57, 0.22),
  Oviraptor: build(0.84, 194, 96, 106, 208, 77, 0.82, 0.84, 1.06, 129, 82, 190, 0.5, 0.13),
}

export const spot: Record<string, string> = {
  Tyrannosaurus: 'Two fingers per hand',
  Triceratops: 'Three face horns',
  Velociraptor: 'Feathers and a curved toe claw',
  Stegosaurus: 'Tall plates and tail spikes',
  Brachiosaurus: 'Longer front legs',
  Ankylosaurus: 'Armour and a tail club',
  Parasaurolophus: 'Long hollow crest',
  Spinosaurus: 'Back sail and paddle tail',
  Allosaurus: 'Small horns above its eyes',
  Pachycephalosaurus: 'Thick dome of bone',
  Diplodocus: 'Long whip-like tail',
  Carnotaurus: 'Short snout and tiny arms',
  Dilophosaurus: 'Two thin head crests',
  Iguanodon: 'A spike on each thumb',
  Styracosaurus: 'Spiky frill and nose horn',
  Therizinosaurus: 'Three long claws per hand',
  Kentrosaurus: 'Plates and long spikes',
  Corythosaurus: 'Helmet-shaped crest',
  Oviraptor: 'Curved toothless beak',
}
