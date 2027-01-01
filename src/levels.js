// The houses, in playing order. This is plain data: src/house.js builds the 3D
// house from it. Adding a house to LEVELS also adds it to the menu.
//
// All sizes are in metres. x and z are the centre of each piece, w is its size
// along x and d its size along z. `turn` counts quarter turns: 0 faces +z,
// 1 faces +x, 2 faces -z and 3 faces -x.
//
// Rules for a fair house:
// - The front door is in the +z wall with the spawn point straight in front of it,
//   because the player and the camera start out in the yard, looking towards -z.
//   Keep the floor free between them. The gap in the wall is made automatically.
// - The patrol never looks at the spawn point, also in hard mode, where the light
//   reaches 5.8 metres.
// - A house of up to 20 x 14 metres keeps the shadows sharp.
// - `targetSeconds` is the time to beat for a star. About five times a perfect
//   run without any hiding leaves room for mistakes.
// - `difficulty` goes from 1 to 3 and is shown in the menu.
// - `squeakyTiles` (optional) are one metre wide and make a noise when the player
//   steps on them. Leave a way around, or make the row one tile deep so that it
//   can be jumped over, also while sneaking.
// - `tutorial` (optional) shows the hints from src/tutorial.js.
// - `intro` (optional) names a `hint-` text from src/i18n.js that explains the new
//   idea of the house.
// - `lock` (optional) is a `key` on the floor and the `door` that it opens. The
//   gap in the wall is 1.5 metres wide, and the door opens towards its back. The
//   patrol stays out of the locked room.
// - `robots` (optional) drive round a `route` in straight lines and beep when they
//   bump into the player. Keep 0.4 metres free on both sides of the route.
// - `night` (optional) makes it dark outside. Every floor is a room, and its
//   `lightSwitch` hangs on the surface of a wall. Switches on the back wall of a
//   room are the easiest to see.
// - `secondHomeowner` (optional) is one more person like `homeowner`, with a
//   `patrol` of their own. Keep the two rounds mostly apart, so that there is
//   always a part of the house where nobody is. Where the rounds touch, the two
//   sometimes stop for a chat. Rounds with as many points and the same walking
//   time stay in step in every mode, until a mess or a noise.
// - `upstairs` (optional) is a second storey inside the same outer walls, with
//   `floors`, `rugs`, `walls`, `blocks`, `furniture`, `hidingSpots`, `messes` and
//   `diamonds` of its own. Heights are measured from its floor. `stairs` leads
//   there: `x` and `z` are the middle, the size is 1.4 x 3.8 metres, and the lowest
//   step faces the way that `turn` says. The same area is an opening upstairs.
//   Keep one metre free in front of the lowest step, and beyond the highest one
//   upstairs. Points of the `patrol` with `storey: 1` are upstairs. The ceiling
//   keeps the player from climbing on a box of 1.5 metres downstairs. Locks,
//   robots, light switches and squeaky tiles only work downstairs.
// - `needsHiding` (optional) keeps the daily challenge from closing the hiding spots
//   of a house that is too hard without them. The tests tell when it is needed.
//
// - `shop` (optional) is 'bakery' for a shop instead of a home. It has its own lot in
//   src/town.js, its own texts and icon, and a sign over the door. Give the clerk
//   `isBaker` in `homeowner`. The furniture of a shop is in src/shop-furniture.js.
//
// Windows, paintings and the yard are added automatically.

export const LEVELS = [
  // House 1: two rooms and a slow homeowner.
  {
    tutorial: true,
    difficulty: 1,
    targetSeconds: 60,
    ground: 0x6fd35a,
    wallColor: 0xfff3d6,
    homeowner: { patrolSpeed: 1.6, clothes: 0x3fb8c9, hat: 0x3f7de0 },
    spawn: { x: -5, z: 4 },
    floors: [
      { x: -3.5, z: 0, w: 9, d: 12, colors: [0xffd9a0, 0xffcb85] },
      { x: 4.5, z: 0, w: 7, d: 12, colors: [0xbfeaff, 0xa3dcf7] },
    ],
    rugs: [
      { x: -4, z: 0, w: 4, d: 3, color: 0xff7eb6 },
      { x: 4.8, z: 2.5, w: 3, d: 3, color: 0x9b7bff },
    ],
    walls: [
      { x: 0, z: -6.15, w: 16.6, d: 0.3 },
      { x: 0, z: 6.15, w: 16.6, d: 0.3 },
      { x: -8.15, z: 0, w: 0.3, d: 12 },
      { x: 8.15, z: 0, w: 0.3, d: 12 },
      // Inner wall with a doorway in the middle.
      { x: 1, z: -3.5, w: 0.3, d: 5 },
      { x: 1, z: 3.5, w: 0.3, d: 5 },
    ],
    blocks: [
      { x: -6.8, z: -4.8, w: 1.2, h: 0.8, d: 1.2, color: 0xff5d5d },
      { x: -5.6, z: -4.8, w: 1.2, h: 1.5, d: 1.2, color: 0xffd43b },
    ],
    // The front door sits inside the wall behind the spawn point.
    exit: { x: -5, z: 6.15, turn: 2 },
    furniture: [
      { type: 'table', x: -1.5, z: -4.2 },
      { type: 'table', x: 5.8, z: -3.5 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -7.45, z: 0, turn: 1 },
      { type: 'wardrobe', x: 0.35, z: 4, turn: 3 },
      { type: 'wardrobe', x: 3, z: -5.5 },
      { type: 'bed', x: 6.7, z: 4.4, turn: 3 },
    ],
    messes: [
      { type: 'juice', x: -1.5, y: 0.8, z: -4, spill: { x: -1.5, z: -2.7 } },
      { type: 'books', x: 5.8, y: 0.8, z: -3.3, spill: { x: 5.8, z: -2 } },
    ],
    // The homeowner starts at the first point and walks round the list for ever.
    // The route never looks at the starting point of the player.
    patrol: [
      { x: 4.2, z: -1.5 },
      { x: 6.8, z: 1.5 },
      { x: 3.2, z: 3 },
      { x: 2, z: 0 },
      { x: -1.2, z: -0.5 },
      { x: -4.8, z: -2.4 },
      { x: -1.2, z: -1.5 },
    ],
    // y is the height of whatever the diamond floats above.
    diamonds: [
      { x: -4, z: 0 },
      { x: -5.6, y: 1.5, z: -4.8 },
      { x: -1.5, z: -5.4 },
      { x: 7.2, z: -5.2 },
      { x: 2.4, z: 4.8 },
    ],
  },

  // House 2: four rooms in a ring, so there is always another way round.
  {
    difficulty: 2,
    targetSeconds: 70,
    ground: 0xa5d84a,
    wallColor: 0xe3f6e5,
    homeowner: { patrolSpeed: 1.8, clothes: 0xff8fb3, hat: 0xd6457f },
    spawn: { x: -7, z: 4 },
    floors: [
      { x: -4.5, z: 3, w: 9, d: 6, colors: [0xffd9a0, 0xffcb85] },
      { x: 4.5, z: 3, w: 9, d: 6, colors: [0xffffff, 0xffd1d1] },
      { x: 4.5, z: -3, w: 9, d: 6, colors: [0xe2d4ff, 0xd2bfff] },
      { x: -4.5, z: -3, w: 9, d: 6, colors: [0xc9f2d0, 0xb0e8ba] },
    ],
    rugs: [
      { x: -5.5, z: 2.2, w: 3, d: 2.4, color: 0x4dabf7 },
      { x: 4.6, z: -2, w: 4, d: 2, color: 0xff7eb6 },
      { x: -4.5, z: -3, w: 3, d: 2, color: 0xff9f1c },
    ],
    walls: [
      { x: 0, z: -6.15, w: 18.6, d: 0.3 },
      { x: 0, z: 6.15, w: 18.6, d: 0.3 },
      { x: -9.15, z: 0, w: 0.3, d: 12 },
      { x: 9.15, z: 0, w: 0.3, d: 12 },
      // Left to right, with a doorway on both sides.
      { x: -7.25, z: 0, w: 3.5, d: 0.3 },
      { x: 0, z: 0, w: 7, d: 0.3 },
      { x: 7.25, z: 0, w: 3.5, d: 0.3 },
      // Back to front, with a doorway on both sides.
      { x: 0, z: -5, w: 0.3, d: 2 },
      { x: 0, z: -1.075, w: 0.3, d: 1.85 },
      { x: 0, z: 1.075, w: 0.3, d: 1.85 },
      { x: 0, z: 5, w: 0.3, d: 2 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 8.4, z: 0.9, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 8.4, z: 3.4, w: 1.2, h: 0.9, d: 3.6, color: 0xff9f6b },
      // Steps to climb in the study.
      { x: -8.3, z: -0.9, w: 1.2, h: 0.8, d: 1.2, color: 0x4dabf7 },
      { x: -8.3, z: -2.1, w: 1.2, h: 1.5, d: 1.2, color: 0xff5d5d },
    ],
    exit: { x: -7, z: 6.15, turn: 2 },
    furniture: [
      { type: 'table', x: -3.6, z: 4.8 },
      { type: 'table', x: 4.5, z: 4 },
      { type: 'table', x: -6.5, z: -4.9 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -8.45, z: 2, turn: 1 },
      { type: 'wardrobe', x: -2, z: 0.6 },
      { type: 'wardrobe', x: 1.6, z: 5.55, turn: 2 },
      { type: 'bed', x: 4.6, z: -4.7 },
      { type: 'bed', x: 7.6, z: -4.7 },
      { type: 'wardrobe', x: 0.6, z: -1.05, turn: 1 },
      { type: 'sofa', x: -2.2, z: -5.45 },
    ],
    messes: [
      { type: 'juice', x: 4.5, y: 0.8, z: 3.8, spill: { x: 4.5, z: 2.5 } },
      { type: 'books', x: -6.5, y: 0.8, z: -4.7, spill: { x: -6.5, z: -3.4 } },
    ],
    patrol: [
      { x: 4.5, z: -2 },
      { x: 1.8, z: -3 },
      { x: -2.5, z: -3 },
      { x: -6, z: -2.2 },
      { x: -1.5, z: 2.4 },
      { x: 2.5, z: 2 },
      { x: 6.5, z: 1.6 },
    ],
    diamonds: [
      { x: -5.5, z: 1.4 },
      { x: 7, z: 5.3 },
      { x: 8.4, y: 0.9, z: 2.6 },
      { x: 6.1, z: -5.2 },
      { x: -4.4, z: -5.2 },
      { x: -8.3, y: 1.5, z: -2.1 },
    ],
  },

  // House 3: five rooms along a hallway, and the fastest homeowner.
  {
    difficulty: 3,
    targetSeconds: 90,
    ground: 0x4fc48a,
    wallColor: 0xffe6f0,
    homeowner: { patrolSpeed: 2, clothes: 0xffc53d, hat: 0xff7a1a },
    spawn: { x: -7, z: 5 },
    floors: [
      { x: 0, z: 0, w: 20, d: 3, colors: [0xffffff, 0xcfd8ff] },
      { x: -5, z: 4.25, w: 10, d: 5.5, colors: [0xffd9a0, 0xffcb85] },
      { x: 5, z: 4.25, w: 10, d: 5.5, colors: [0xc9f2d0, 0xb0e8ba] },
      { x: -6.75, z: -4.25, w: 6.5, d: 5.5, colors: [0xe2d4ff, 0xd2bfff] },
      { x: 0, z: -4.25, w: 7, d: 5.5, colors: [0xffffff, 0xffd1d1] },
      { x: 6.75, z: -4.25, w: 6.5, d: 5.5, colors: [0xbfeaff, 0xa3dcf7] },
    ],
    rugs: [
      { x: 0, z: 0, w: 14, d: 1.4, color: 0xff5d5d },
      { x: 6.8, z: 4.2, w: 3, d: 2.6, color: 0x9b7bff },
      { x: -6.4, z: -3.4, w: 2.4, d: 2, color: 0x4dabf7 },
      { x: 6.6, z: -3.2, w: 3, d: 1.8, color: 0xffd43b },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Back side of the hallway, with three doorways.
      { x: -8.85, z: -1.5, w: 2.3, d: 0.3 },
      { x: -3.35, z: -1.5, w: 4.7, d: 0.3 },
      { x: 3.35, z: -1.5, w: 4.7, d: 0.3 },
      { x: 8.85, z: -1.5, w: 2.3, d: 0.3 },
      // Front side of the hallway, with two doorways.
      { x: -7, z: 1.5, w: 6, d: 0.3 },
      { x: 1, z: 1.5, w: 6, d: 0.3 },
      { x: 8, z: 1.5, w: 4, d: 0.3 },
      // Between the two front rooms, with a doorway.
      { x: 0, z: 2.425, w: 0.3, d: 1.55 },
      { x: 0, z: 6.1, w: 0.3, d: 1.8 },
      // Between the back rooms. Only the right one has a doorway.
      { x: -3.5, z: -4.325, w: 0.3, d: 5.35 },
      { x: 3.5, z: -6.25, w: 0.3, d: 1.5 },
      { x: 3.5, z: -2.575, w: 0.3, d: 1.85 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: -2.7, z: -6.4, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: -0.2, z: -6.4, w: 3.6, h: 0.9, d: 1.2, color: 0xff9f6b },
      // Steps to climb in the living room.
      { x: 9.3, z: 2.4, w: 1.2, h: 0.8, d: 1.2, color: 0x58d64a },
      { x: 9.3, z: 3.6, w: 1.2, h: 1.5, d: 1.2, color: 0xff7eb6 },
    ],
    exit: { x: -7, z: 7.15, turn: 2 },
    furniture: [
      { type: 'table', x: -4, z: 5.9 },
      { type: 'table', x: 4.2, z: 5.1 },
      { type: 'table', x: -1.6, z: -4 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -9.45, z: 3.2, turn: 1 },
      { type: 'wardrobe', x: -5.2, z: 2.1 },
      { type: 'wardrobe', x: 1.3, z: 6.55, turn: 2 },
      { type: 'sofa', x: 8, z: 6.45, turn: 2 },
      { type: 'wardrobe', x: 9.4, z: 0, turn: 3 },
      { type: 'bed', x: -8.8, z: -5.7 },
      { type: 'wardrobe', x: -4.1, z: -4.5, turn: 3 },
      { type: 'wardrobe', x: 2.9, z: -2.6, turn: 3 },
      { type: 'bed', x: 6.6, z: -5.7 },
      { type: 'wardrobe', x: 9, z: -2.1, turn: 2 },
    ],
    messes: [
      { type: 'books', x: -4, y: 0.8, z: 5.7, spill: { x: -4, z: 4.4 } },
      { type: 'juice', x: 4.2, y: 0.8, z: 4.9, spill: { x: 4.2, z: 3.6 } },
      { type: 'juice', x: -1.2, y: 0.8, z: -4, spill: { x: 0.4, z: -4 } },
    ],
    patrol: [
      { x: 6.7, z: -3 },
      { x: 1.6, z: -4.5 },
      { x: 0, z: 0 },
      { x: -6.7, z: -3 },
      { x: -1.5, z: 4 },
      { x: 2.4, z: 3.8 },
      { x: 6.8, z: 3.4 },
      { x: 5, z: 0 },
    ],
    diamonds: [
      { x: -1, z: 6.2 },
      { x: 4.2, z: 6.4 },
      { x: 9.3, y: 1.5, z: 3.6 },
      { x: -8, z: 0 },
      { x: -6.6, z: -6.2 },
      { x: 0.6, y: 0.9, z: -6.4 },
      { x: 4.6, z: -6.2 },
      { x: 9.2, z: -4.6 },
    ],
  },

  // House 4: a music room in the middle, and floor tiles that squeak.
  {
    difficulty: 3,
    targetSeconds: 90,
    ground: 0x7fd6a0,
    wallColor: 0xe6ecff,
    homeowner: { patrolSpeed: 1.8, clothes: 0x9b7bff, hat: 0x58d64a },
    spawn: { x: -7, z: 5 },
    floors: [
      { x: 0, z: 0, w: 8, d: 14, colors: [0xffffff, 0xcfe8ff] },
      { x: -7, z: 4, w: 6, d: 6, colors: [0xc9f2d0, 0xb0e8ba] },
      { x: 7, z: 4, w: 6, d: 6, colors: [0xffffff, 0xffd1d1] },
      { x: -7, z: -3, w: 6, d: 8, colors: [0xe2d4ff, 0xd2bfff] },
      { x: 7, z: -3, w: 6, d: 8, colors: [0xbfeaff, 0xa3dcf7] },
    ],
    rugs: [
      { x: 0, z: 0, w: 2, d: 2, color: 0xff7eb6 },
      { x: -7.4, z: 3.6, w: 3, d: 2, color: 0x4dabf7 },
      { x: 7, z: 3.6, w: 2.6, d: 2, color: 0x9b7bff },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Both sides of the music room, with two doorways each.
      { x: -4, z: -6, w: 0.3, d: 2 },
      { x: -4, z: 0, w: 0.3, d: 6 },
      { x: -4, z: 6, w: 0.3, d: 2 },
      { x: 4, z: -6, w: 0.3, d: 2 },
      { x: 4, z: 0, w: 0.3, d: 6 },
      { x: 4, z: 6, w: 0.3, d: 2 },
      // Between the front and back rooms, with a doorway on both sides.
      { x: -9, z: 1, w: 2, d: 0.3 },
      { x: -5.075, z: 1, w: 1.85, d: 0.3 },
      { x: 5.075, z: 1, w: 1.85, d: 0.3 },
      { x: 9, z: 1, w: 2, d: 0.3 },
    ],
    blocks: [
      // Steps to climb in the kitchen.
      { x: 8.1, z: 6.3, w: 1.2, h: 0.8, d: 1.2, color: 0x4dabf7 },
      { x: 9.3, z: 6.3, w: 1.2, h: 1.5, d: 1.2, color: 0xffd43b },
    ],
    exit: { x: -7, z: 7.15, turn: 2 },
    furniture: [
      { type: 'table', x: 5.2, z: 5.9 },
      { type: 'table', x: 5.2, z: -1.2 },
    ],
    hidingSpots: [
      { type: 'wardrobe', x: -5.05, z: 1.6 },
      { type: 'sofa', x: -0.8, z: 6.45, turn: 2 },
      { type: 'wardrobe', x: 2.6, z: 6.55, turn: 2 },
      { type: 'wardrobe', x: -2.2, z: -6.55 },
      { type: 'sofa', x: -9.45, z: -0.7, turn: 1 },
      { type: 'wardrobe', x: -6.8, z: -6.55 },
      { type: 'wardrobe', x: 5.1, z: -6.55 },
      { type: 'bed', x: 8.7, z: -1.6, turn: 3 },
      { type: 'wardrobe', x: 9.5, z: 2.7, turn: 3 },
    ],
    messes: [
      { type: 'juice', x: 5.2, y: 0.8, z: 5.7, spill: { x: 5.2, z: 4.4 } },
      { type: 'books', x: 5.2, y: 0.8, z: -1.4, spill: { x: 5.2, z: -2.7 } },
    ],
    squeakyTiles: [
      // Half of the first doorway, to meet a tile that is easy to walk around.
      { x: -4.5, z: 3.5 },
      // A ring around the rug in the music room.
      { x: -1.5, z: -1.5 },
      { x: -0.5, z: -1.5 },
      { x: 0.5, z: -1.5 },
      { x: 1.5, z: -1.5 },
      { x: -1.5, z: -0.5 },
      { x: 1.5, z: -0.5 },
      { x: -1.5, z: 0.5 },
      { x: 1.5, z: 0.5 },
      { x: -1.5, z: 1.5 },
      { x: -0.5, z: 1.5 },
      { x: 0.5, z: 1.5 },
      { x: 1.5, z: 1.5 },
      // The whole left doorway, and half of the right one.
      { x: -7.5, z: 0.5 },
      { x: -6.5, z: 0.5 },
      { x: 6.5, z: 0.5 },
      // Two rows to zigzag between in the back left room.
      { x: -9.5, z: -2.5 },
      { x: -8.5, z: -2.5 },
      { x: -7.5, z: -2.5 },
      { x: -6.5, z: -2.5 },
      { x: -7.5, z: -4.5 },
      { x: -6.5, z: -4.5 },
      { x: -5.5, z: -4.5 },
      { x: -4.5, z: -4.5 },
      // A fence around the back right corner.
      { x: 7.5, z: -6.5 },
      { x: 7.5, z: -5.5 },
      { x: 7.5, z: -4.5 },
      { x: 8.5, z: -4.5 },
      { x: 9.5, z: -4.5 },
    ],
    patrol: [
      { x: 2.8, z: -3.6 },
      { x: 6.4, z: -3.4 },
      { x: 7.2, z: 2.6 },
      { x: 2.8, z: 3.8 },
      { x: -2.9, z: 0 },
      { x: -2.6, z: -3.8 },
      { x: -8.4, z: -3.5 },
    ],
    diamonds: [
      { x: 0, z: 0 },
      { x: -3.2, z: 6.2 },
      { x: 9.3, y: 1.5, z: 6.3 },
      { x: 4.8, z: 1.9 },
      { x: 9, z: -6 },
      { x: 1.5, z: -6.2 },
      { x: -4.8, z: -6.2 },
    ],
  },

  // House 5: a locked room in the middle, and a key on the far side of the house.
  {
    intro: 'key',
    difficulty: 2,
    targetSeconds: 90,
    ground: 0x8edb5a,
    wallColor: 0xfff0c9,
    homeowner: { patrolSpeed: 1.8, clothes: 0x58c46a, hat: 0xffc21a },
    spawn: { x: -8, z: 5 },
    floors: [
      { x: -5, z: 4, w: 10, d: 6, colors: [0xffd9a0, 0xffcb85] },
      { x: 5, z: 4, w: 10, d: 6, colors: [0xffffff, 0xffd1d1] },
      { x: -7, z: -3, w: 6, d: 8, colors: [0xc9f2d0, 0xb0e8ba] },
      { x: 0, z: -5.25, w: 8, d: 3.5, colors: [0xffffff, 0xcfd8ff] },
      { x: 0, z: -1.25, w: 8, d: 4.5, colors: [0xe2d4ff, 0xd2bfff] },
      { x: 7, z: -3, w: 6, d: 8, colors: [0xbfeaff, 0xa3dcf7] },
    ],
    rugs: [
      { x: -6, z: 3.4, w: 3, d: 2.2, color: 0x4dabf7 },
      { x: 0, z: -1.2, w: 4, d: 2.4, color: 0xffd43b },
      { x: 6.6, z: -2.6, w: 2.6, d: 2.4, color: 0xff7eb6 },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Between the front and the back, with a doorway on both sides and the
      // locked door in the middle.
      { x: -8.15, z: 1, w: 3.7, d: 0.3 },
      { x: -1.625, z: 1, w: 5.75, d: 0.3 },
      { x: 4.375, z: 1, w: 3.25, d: 0.3 },
      { x: 9, z: 1, w: 2, d: 0.3 },
      // Between the two front rooms, with a doorway.
      { x: 0, z: 2.075, w: 0.3, d: 1.85 },
      { x: 0, z: 6, w: 0.3, d: 2 },
      // Both ends of the back hallway, with a doorway each.
      { x: -4, z: -6.6, w: 0.3, d: 0.8 },
      { x: -4, z: -1.675, w: 0.3, d: 5.05 },
      { x: 4, z: -6.6, w: 0.3, d: 0.8 },
      { x: 4, z: -1.675, w: 0.3, d: 5.05 },
      // Between the hallway and the locked room.
      { x: 0, z: -3.5, w: 7.7, d: 0.3 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 9.4, z: 2.1, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 9.4, z: 4.6, w: 1.2, h: 0.9, d: 3.6, color: 0xff9f6b },
      // Steps to climb in the bedroom.
      { x: -9.3, z: -6.3, w: 1.2, h: 0.8, d: 1.2, color: 0x4dabf7 },
      { x: -8.1, z: -6.3, w: 1.2, h: 1.5, d: 1.2, color: 0xff5d5d },
      // A stand for the best diamond.
      { x: 0, z: -2.6, w: 1.2, h: 0.8, d: 1.2, color: 0xffb703 },
    ],
    exit: { x: -8, z: 7.15, turn: 2 },
    lock: { key: { x: 0.4, z: -6 }, door: { x: 2, z: 1 } },
    furniture: [
      { type: 'table', x: -4.5, z: 5.9 },
      { type: 'table', x: 4.5, z: 5 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -9.45, z: 2.7, turn: 1 },
      { type: 'wardrobe', x: -0.65, z: 6.1, turn: 3 },
      { type: 'wardrobe', x: 2, z: 6.55, turn: 2 },
      { type: 'bed', x: 8.9, z: -5.7 },
      { type: 'wardrobe', x: 9.5, z: -1.5, turn: 3 },
      { type: 'wardrobe', x: 2.4, z: -6.55 },
      { type: 'sofa', x: -1.8, z: -6.45 },
      { type: 'bed', x: -8.7, z: -2.4, turn: 1 },
      { type: 'wardrobe', x: -4.65, z: -1.6, turn: 3 },
      { type: 'wardrobe', x: -3.4, z: -1.2, turn: 1 },
    ],
    messes: [
      { type: 'books', x: -4.5, y: 0.8, z: 5.7, spill: { x: -4.5, z: 4.4 } },
      { type: 'juice', x: 4.5, y: 0.8, z: 4.8, spill: { x: 4.5, z: 3.5 } },
    ],
    patrol: [
      { x: 6.6, z: 3 },
      { x: 6.4, z: -2.6 },
      { x: 0.4, z: -5 },
      { x: -6.4, z: -4.2 },
      { x: -2, z: 3.2 },
      { x: 2.2, z: 3.6 },
    ],
    diamonds: [
      { x: -2.2, z: 6.2 },
      { x: 9.4, y: 0.9, z: 4.4 },
      { x: 6.4, z: -6.2 },
      { x: -8.1, y: 1.5, z: -6.3 },
      { x: 0, y: 0.8, z: -2.6 },
      { x: 3.2, z: -2.6 },
      { x: -2.4, z: 0.1 },
    ],
  },

  // House 6: four big rooms in a ring, and two robot vacuums.
  {
    intro: 'robot',
    difficulty: 3,
    targetSeconds: 80,
    ground: 0x5fd0a0,
    wallColor: 0xdff4ff,
    homeowner: { patrolSpeed: 1.8, clothes: 0xff7a59, hat: 0x4dabf7 },
    spawn: { x: -7.2, z: 4.2 },
    floors: [
      { x: -4.5, z: 3.5, w: 9, d: 5, colors: [0xffd9a0, 0xffcb85] },
      { x: 4.5, z: 3.5, w: 9, d: 5, colors: [0xc9f2d0, 0xb0e8ba] },
      { x: 3.5, z: -2.5, w: 11, d: 7, colors: [0xe2d4ff, 0xd2bfff] },
      { x: -5.5, z: -2.5, w: 7, d: 7, colors: [0xffffff, 0xffd1d1] },
    ],
    rugs: [
      { x: 1.8, z: -3.2, w: 3.6, d: 2, color: 0xff7eb6 },
      { x: 2, z: 3.6, w: 2.6, d: 1.6, color: 0xffd43b },
    ],
    walls: [
      { x: 0, z: -6.15, w: 18.6, d: 0.3 },
      { x: 0, z: 6.15, w: 18.6, d: 0.3 },
      { x: -9.15, z: 0, w: 0.3, d: 12 },
      { x: 9.15, z: 0, w: 0.3, d: 12 },
      // Between the front and the back, with a wide doorway on both sides.
      { x: -7.65, z: 1, w: 2.7, d: 0.3 },
      { x: -0.1, z: 1, w: 7.2, d: 0.3 },
      { x: 7.55, z: 1, w: 2.9, d: 0.3 },
      // Between the front rooms, and between the back rooms.
      { x: 0, z: 1.775, w: 0.3, d: 1.25 },
      { x: 0, z: 5.5, w: 0.3, d: 1 },
      { x: -2, z: -5.2, w: 0.3, d: 1.6 },
      { x: -2, z: -0.475, w: 0.3, d: 2.65 },
    ],
    blocks: [
      // Kitchen counter and fridge.
      { x: -6.6, z: -5.4, w: 3.6, h: 0.9, d: 1.2, color: 0xff9f6b },
      { x: -4.1, z: -5.4, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      // Steps to climb in the library.
      { x: 8.4, z: 0.2, w: 1.2, h: 0.8, d: 1.2, color: 0x58d64a },
      { x: 8.4, z: -1, w: 1.2, h: 1.5, d: 1.2, color: 0xff5d5d },
    ],
    exit: { x: -7.2, z: 6.15, turn: 2 },
    furniture: [
      { type: 'table', x: 7.6, z: 1.8 },
      { type: 'table', x: -7.6, z: -0.4 },
      { type: 'table', x: 2, z: -1.1 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -8.45, z: 2.4, turn: 1 },
      { type: 'wardrobe', x: -2.4, z: 5.55, turn: 2 },
      { type: 'sofa', x: 1.7, z: 1.7 },
      { type: 'wardrobe', x: 1.6, z: 5.55, turn: 2 },
      { type: 'bed', x: 7.7, z: 5, turn: 3 },
      { type: 'wardrobe', x: -2.65, z: -0.4, turn: 3 },
      { type: 'wardrobe', x: -0.5, z: 0.4, turn: 2 },
      { type: 'sofa', x: 0.6, z: -5.45 },
      { type: 'wardrobe', x: 8.5, z: -4, turn: 3 },
    ],
    messes: [
      { type: 'books', x: 7.6, y: 0.8, z: 2, spill: { x: 7.3, z: 3.2 } },
      { type: 'juice', x: -7.6, y: 0.8, z: -0.6, spill: { x: -7.6, z: -1.9 } },
    ],
    robots: [
      // Round the whole house, against the direction of the homeowner.
      {
        speed: 1.2,
        route: [
          { x: 4.8, z: -3.1 },
          { x: 4.8, z: 3.6 },
          { x: -5, z: 3.6 },
          { x: -5, z: -3.1 },
        ],
      },
      // Back and forth in front of the steps.
      { speed: 1.1, route: [{ x: 6.7, z: -4.9 }, { x: 6.7, z: 0.1 }] },
    ],
    patrol: [
      { x: 2.4, z: -3.4 },
      { x: -6.2, z: -3.4 },
      { x: -2.2, z: 3.6 },
      { x: 3.2, z: 3.4 },
      { x: 5.4, z: 2.6 },
      { x: 5.6, z: -2 },
    ],
    diamonds: [
      { x: -1, z: 2 },
      { x: 5.4, z: 5.3 },
      { x: 8.4, y: 1.5, z: -1 },
      { x: 7.8, z: -5.4 },
      { x: -1.2, z: -5.3 },
      { x: -7.4, y: 0.9, z: -5.4 },
      { x: -3.6, z: 0.2 },
    ],
  },

  // House 7: night-time. Every room has a light that can be switched off.
  {
    intro: 'lights',
    night: true,
    difficulty: 3,
    targetSeconds: 110,
    ground: 0x4fae7a,
    wallColor: 0xe4dcff,
    homeowner: { patrolSpeed: 2, clothes: 0x6c8cff, hat: 0xff5da2 },
    spawn: { x: -8, z: 5 },
    floors: [
      { x: -6.5, z: 3.5, w: 7, d: 7, colors: [0xffd9a0, 0xffcb85], lightSwitch: { x: -4.5, z: 0.15 } },
      { x: 0, z: 3.5, w: 6, d: 7, colors: [0xbfeaff, 0xa3dcf7], lightSwitch: { x: 1.9, z: 0.15 } },
      { x: 6.5, z: 3.5, w: 7, d: 7, colors: [0xffffff, 0xffd1d1], lightSwitch: { x: 4.4, z: 0.15 } },
      { x: -6.5, z: -3.5, w: 7, d: 7, colors: [0xc9f2d0, 0xb0e8ba], lightSwitch: { x: -7, z: -7 } },
      { x: 0, z: -3.5, w: 6, d: 7, colors: [0xffffff, 0xcfd8ff], lightSwitch: { x: 0, z: -7 } },
      { x: 6.5, z: -3.5, w: 7, d: 7, colors: [0xe2d4ff, 0xd2bfff], lightSwitch: { x: 5.6, z: -7 } },
    ],
    rugs: [
      { x: -6.8, z: 3.4, w: 2.4, d: 2.4, color: 0x9b7bff },
      { x: 0, z: 3.6, w: 2.4, d: 2.4, color: 0xffd43b },
      { x: 6.2, z: -3.4, w: 2.4, d: 2.4, color: 0x4dabf7 },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Between the front and the back, with three doorways.
      { x: -8.75, z: 0, w: 2.5, d: 0.3 },
      { x: -3.25, z: 0, w: 4.5, d: 0.3 },
      { x: 3.25, z: 0, w: 4.5, d: 0.3 },
      { x: 8.75, z: 0, w: 2.5, d: 0.3 },
      // From left to right, with two doorways in each wall.
      { x: -3, z: -5.75, w: 0.3, d: 2.5 },
      { x: -3, z: -1.325, w: 0.3, d: 2.35 },
      { x: -3, z: 1.325, w: 0.3, d: 2.35 },
      { x: -3, z: 5.75, w: 0.3, d: 2.5 },
      { x: 3, z: -5.75, w: 0.3, d: 2.5 },
      { x: 3, z: -1.325, w: 0.3, d: 2.35 },
      { x: 3, z: 1.325, w: 0.3, d: 2.35 },
      { x: 3, z: 5.75, w: 0.3, d: 2.5 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 9.4, z: 0.8, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 9.4, z: 3.3, w: 1.2, h: 0.9, d: 3.6, color: 0xff9f6b },
      // Steps to climb in the back left room.
      { x: -3.75, z: -6.4, w: 1.2, h: 0.8, d: 1.2, color: 0xffd43b },
      { x: -4.95, z: -6.4, w: 1.2, h: 1.5, d: 1.2, color: 0xff7eb6 },
    ],
    exit: { x: -8, z: 7.15, turn: 2 },
    furniture: [
      { type: 'table', x: -4.7, z: 5.9 },
      { type: 'table', x: 5, z: 5.7 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -9.45, z: 2.8, turn: 1 },
      { type: 'wardrobe', x: -2.35, z: 5.8, turn: 1 },
      { type: 'sofa', x: 0.2, z: 6.45, turn: 2 },
      { type: 'wardrobe', x: 8, z: 6.55, turn: 2 },
      { type: 'wardrobe', x: 9.5, z: -1.4, turn: 3 },
      { type: 'bed', x: 8.9, z: -5.7 },
      { type: 'wardrobe', x: -2.35, z: -1.2, turn: 1 },
      { type: 'wardrobe', x: 2.05, z: -6.55 },
      { type: 'bed', x: -8.9, z: -5.7 },
      { type: 'sofa', x: -9.45, z: -1.6, turn: 1 },
    ],
    messes: [
      { type: 'books', x: -4.7, y: 0.8, z: 5.7, spill: { x: -4.7, z: 4.4 } },
      { type: 'juice', x: 5, y: 0.8, z: 5.5, spill: { x: 5, z: 4.2 } },
    ],
    // The front left room is safe, but every other room is visited.
    patrol: [
      { x: 6.4, z: 2.8 },
      { x: 6.4, z: -3 },
      { x: 0, z: -3.6 },
      { x: -5.8, z: -3.4 },
      { x: -0.4, z: -2.4 },
      { x: 0.2, z: 2.8 },
    ],
    diamonds: [
      { x: -3.8, z: 1.2 },
      { x: 2.2, z: 6.2 },
      { x: 9.4, y: 0.9, z: 4.2 },
      { x: 9.4, z: 6 },
      { x: 4.1, z: -6.2 },
      { x: 2.3, z: -0.9 },
      { x: -4.95, y: 1.5, z: -6.4 },
      { x: -8.4, z: -3.6 },
    ],
  },

  // House 8: a dark house with squeaky floors, built like a pinwheel round a small
  // room in the middle.
  {
    intro: 'night-squeak',
    needsHiding: true,
    night: true,
    difficulty: 3,
    targetSeconds: 120,
    ground: 0x3f9f86,
    wallColor: 0xd9e6ff,
    homeowner: { patrolSpeed: 1.8, clothes: 0xff9f6b, hat: 0x7a5cff },
    spawn: { x: -8, z: 5 },
    floors: [
      { x: -3.5, z: 4.5, w: 13, d: 5, colors: [0xffd9a0, 0xffcb85], lightSwitch: { x: -4.6, z: 2.15 } },
      { x: 6.5, z: 2.5, w: 7, d: 9, colors: [0xffffff, 0xffd1d1], lightSwitch: { x: 4.3, z: -1.85 } },
      { x: 3.5, z: -4.5, w: 13, d: 5, colors: [0xe2d4ff, 0xd2bfff], lightSwitch: { x: 4.6, z: -7 } },
      { x: -6.5, z: -2.5, w: 7, d: 9, colors: [0xc9f2d0, 0xb0e8ba], lightSwitch: { x: -3.7, z: -7 } },
      { x: 0, z: 0, w: 6, d: 4, colors: [0xbfeaff, 0xa3dcf7], lightSwitch: { x: -1.2, z: -1.85 } },
    ],
    rugs: [
      { x: -7, z: 4.4, w: 2.6, d: 2, color: 0x4dabf7 },
      { x: 6.6, z: 2.6, w: 2.4, d: 2.4, color: 0xffd43b },
      { x: 5.6, z: -4.4, w: 3, d: 1.8, color: 0xff7eb6 },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Behind the front left room, with doorways to the back and to the middle.
      { x: -8.95, z: 2, w: 2.1, d: 0.3 },
      { x: -3.5, z: 2, w: 5, d: 0.3 },
      { x: 1.825, z: 2, w: 2.05, d: 0.3 },
      // Left side of the front right room, with a doorway.
      { x: 3, z: 0.875, w: 0.3, d: 5.45 },
      { x: 3, z: 6.2, w: 0.3, d: 1.6 },
      // In front of the back right room, with two doorways.
      { x: -0.925, z: -2, w: 3.85, d: 0.3 },
      { x: 4.1, z: -2, w: 3, d: 0.3 },
      { x: 8.7, z: -2, w: 2.6, d: 0.3 },
      // Right side of the back left room, with a doorway.
      { x: -3, z: -6.2, w: 0.3, d: 1.6 },
      { x: -3, z: -0.875, w: 0.3, d: 5.45 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 9.4, z: -1, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 9.4, z: 1.5, w: 1.2, h: 0.9, d: 3.6, color: 0xff9f6b },
      // Steps to climb in the back right room.
      { x: 9.3, z: -2.9, w: 1.2, h: 0.8, d: 1.2, color: 0x58d64a },
      { x: 9.3, z: -4.1, w: 1.2, h: 1.5, d: 1.2, color: 0xff5d5d },
    ],
    exit: { x: -8, z: 7.15, turn: 2 },
    furniture: [
      { type: 'table', x: -4, z: 5.9 },
      { type: 'table', x: 4.7, z: 0.5 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -9.45, z: 3.4, turn: 1 },
      { type: 'wardrobe', x: -2.4, z: 2.6 },
      { type: 'sofa', x: -0.4, z: 6.45, turn: 2 },
      { type: 'wardrobe', x: 9.5, z: 5.2, turn: 3 },
      { type: 'sofa', x: 7.4, z: -6.45 },
      { type: 'wardrobe', x: 0.7, z: -6.55 },
      { type: 'wardrobe', x: -2.35, z: 1, turn: 1 },
      { type: 'wardrobe', x: -3.65, z: -0.6, turn: 3 },
      { type: 'bed', x: -8.7, z: -0.8, turn: 1 },
    ],
    messes: [
      { type: 'books', x: -4, y: 0.8, z: 5.7, spill: { x: -4, z: 4.4 } },
      { type: 'juice', x: 4.7, y: 0.8, z: 0.7, spill: { x: 4.9, z: 2 } },
    ],
    squeakyTiles: [
      // Half of the doorway to the back left room.
      { x: -6.5, z: 2.5 },
      // The whole doorway to the kitchen, to jump over.
      { x: 3.5, z: 3.5 },
      { x: 3.5, z: 4.5 },
      { x: 3.5, z: 5.5 },
      // A row in the middle room, open at one end.
      { x: -2.5, z: -0.5 },
      { x: -1.5, z: -0.5 },
      { x: -0.5, z: -0.5 },
      { x: 0.5, z: -0.5 },
      // Two rows to zigzag between in the long back room.
      { x: -0.5, z: -6.5 },
      { x: -0.5, z: -5.5 },
      { x: -0.5, z: -4.5 },
      { x: 3.5, z: -4.5 },
      { x: 3.5, z: -3.5 },
      { x: 3.5, z: -2.5 },
      // A fence around the back left corner.
      { x: -7.5, z: -6.5 },
      { x: -7.5, z: -5.5 },
      { x: -7.5, z: -4.5 },
      { x: -8.5, z: -4.5 },
      { x: -9.5, z: -4.5 },
    ],
    // Through every room, but only to the far end of the front left one.
    patrol: [
      { x: 6.6, z: 2.6 },
      { x: 6.4, z: -4.2 },
      { x: -5.6, z: -3 },
      { x: 1.6, z: -3.8 },
      { x: 0.2, z: 0.4 },
      { x: 1, z: 4.3 },
    ],
    diamonds: [
      { x: 2.3, z: 6.2 },
      { x: 9.4, y: 0.9, z: 2.4 },
      { x: 5.2, z: 6.2 },
      { x: 9.3, y: 1.5, z: -4.1 },
      { x: -2.2, z: -6.2 },
      { x: -2.3, z: -1.3 },
      { x: -9, z: -6 },
      { x: -3.8, z: 1.1 },
    ],
  },

  // House 9: a locked room in the middle, and a robot vacuum that circles the key.
  {
    intro: 'key-robot',
    difficulty: 3,
    targetSeconds: 120,
    ground: 0x9ad64f,
    wallColor: 0xffe9d6,
    homeowner: { patrolSpeed: 1.8, clothes: 0x4dabf7, hat: 0x2fbf8f },
    spawn: { x: -8.2, z: 5 },
    floors: [
      { x: -5, z: 4.25, w: 10, d: 5.5, colors: [0xffd9a0, 0xffcb85] },
      { x: 5, z: 4.25, w: 10, d: 5.5, colors: [0xffffff, 0xffd1d1] },
      { x: -7.5, z: -0.5, w: 5, d: 4, colors: [0xc9f2d0, 0xb0e8ba] },
      { x: -2.5, z: -0.5, w: 5, d: 4, colors: [0xffffff, 0xcfd8ff] },
      { x: 2.5, z: -0.5, w: 5, d: 4, colors: [0xfff0b8, 0xffe38a] },
      { x: 7.5, z: -0.5, w: 5, d: 4, colors: [0xbfeaff, 0xa3dcf7] },
      { x: -4, z: -4.75, w: 12, d: 4.5, colors: [0xe2d4ff, 0xd2bfff] },
      { x: 6, z: -4.75, w: 8, d: 4.5, colors: [0xc9f2d0, 0xb0e8ba] },
    ],
    rugs: [
      { x: -6.4, z: 4.2, w: 2.6, d: 2, color: 0x9b7bff },
      { x: -2.5, z: -0.85, w: 1.5, d: 1, color: 0xffd43b },
      { x: 2.5, z: -0.9, w: 2.4, d: 2, color: 0xff7eb6 },
      { x: -4.4, z: -4.6, w: 3.4, d: 1.8, color: 0x4dabf7 },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Behind the front rooms, with a doorway on both sides and the locked door.
      { x: -9.2, z: 1.5, w: 1.6, d: 0.3 },
      { x: -2.425, z: 1.5, w: 8.35, d: 0.3 },
      { x: 4.925, z: 1.5, w: 3.35, d: 0.3 },
      { x: 9.2, z: 1.5, w: 1.6, d: 0.3 },
      // In front of the back rooms, with three doorways.
      { x: -9.2, z: -2.5, w: 1.6, d: 0.3 },
      { x: -5, z: -2.5, w: 3.2, d: 0.3 },
      { x: 2.5, z: -2.5, w: 8.2, d: 0.3 },
      { x: 9.2, z: -2.5, w: 1.6, d: 0.3 },
      // Between the four rooms in the middle.
      { x: -5, z: -0.5, w: 0.3, d: 3.7 },
      { x: 0, z: -0.5, w: 0.3, d: 3.7 },
      { x: 5, z: -0.5, w: 0.3, d: 3.7 },
      // Between the front rooms, and between the back rooms, with a doorway each.
      { x: 0, z: 2.525, w: 0.3, d: 1.75 },
      { x: 0, z: 6.1, w: 0.3, d: 1.8 },
      { x: 2, z: -6.45, w: 0.3, d: 1.1 },
      { x: 2, z: -3.375, w: 0.3, d: 1.45 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 9.4, z: 2.3, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 9.4, z: 4.8, w: 1.2, h: 0.9, d: 3.6, color: 0xff9f6b },
      // Steps to climb in the long back room.
      { x: -9.3, z: -6.3, w: 1.2, h: 0.8, d: 1.2, color: 0x4dabf7 },
      { x: -9.3, z: -5.1, w: 1.2, h: 1.5, d: 1.2, color: 0xffd43b },
      // A stand for the best diamond.
      { x: 2.5, z: -1.2, w: 1.2, h: 0.8, d: 1.2, color: 0xffb703 },
    ],
    exit: { x: -8.2, z: 7.15, turn: 2 },
    lock: { key: { x: -2.5, z: -0.85 }, door: { x: 2.5, z: 1.5 } },
    furniture: [
      { type: 'table', x: -2, z: 6 },
      { type: 'table', x: 4.4, z: 5.8 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -9.45, z: 3, turn: 1 },
      { type: 'wardrobe', x: -4.4, z: 6.55, turn: 2 },
      { type: 'wardrobe', x: 1.2, z: 6.55, turn: 2 },
      { type: 'sofa', x: 4.9, z: 2.15 },
      { type: 'wardrobe', x: 9.5, z: -0.5, turn: 3 },
      { type: 'bed', x: 8.9, z: -5.7 },
      { type: 'wardrobe', x: 4.8, z: -6.55 },
      { type: 'sofa', x: -1, z: -6.45 },
      { type: 'wardrobe', x: -5.4, z: -6.55 },
      { type: 'wardrobe', x: -5.65, z: -0.6, turn: 3 },
      { type: 'wardrobe', x: 0.65, z: -0.6, turn: 1 },
    ],
    messes: [
      { type: 'books', x: -2, y: 0.8, z: 5.8, spill: { x: -2.4, z: 4.4 } },
      { type: 'juice', x: 4.4, y: 0.8, z: 5.6, spill: { x: 4.4, z: 4.3 } },
    ],
    robots: [
      // Round and round the key.
      {
        speed: 1.1,
        route: [
          { x: -4.1, z: -1.7 },
          { x: -4.1, z: 0 },
          { x: -0.9, z: 0 },
          { x: -0.9, z: -1.7 },
        ],
      },
      // From the kitchen to the back left corner, and the same way back.
      {
        speed: 1.3,
        route: [
          { x: 7.5, z: 4.3 },
          { x: 7.5, z: -5 },
          { x: -7.5, z: -5 },
          { x: -7.5, z: -0.2 },
          { x: -7.5, z: -5 },
          { x: 7.5, z: -5 },
        ],
      },
    ],
    // Never into the front left room, but the light reaches in from the kitchen.
    patrol: [
      { x: 1.8, z: 4.2 },
      { x: 6.4, z: 3.6 },
      { x: 7, z: -0.6 },
      { x: 5.4, z: -4.4 },
      { x: -3.4, z: -4 },
      { x: -7.2, z: -1.6 },
      { x: -2.6, z: -4.2 },
      { x: 4, z: -4.8 },
      { x: 8, z: 0.2 },
    ],
    diamonds: [
      { x: -1, z: 2.4 },
      { x: 9.4, y: 0.9, z: 4.8 },
      { x: 9.2, z: -3.3 },
      { x: 3, z: -6.2 },
      { x: -9.3, y: 1.5, z: -5.1 },
      { x: -4.3, z: 0.8 },
      { x: 2.5, y: 0.8, z: -1.2 },
      { x: 4.3, z: 0.8 },
    ],
  },

  // House 10: two homeowners. One walks round the right side, the other the left, and
  // they meet in the front room in the middle.
  {
    intro: 'two',
    difficulty: 3,
    targetSeconds: 110,
    ground: 0x66cf73,
    wallColor: 0xfff0dc,
    homeowner: { patrolSpeed: 1.7, clothes: 0x3fb8c9, hat: 0xff5d5d },
    secondHomeowner: {
      patrolSpeed: 1.5,
      clothes: 0xff8fb3,
      hat: 0xffc21a,
      patrol: [
        { x: -6.4, z: -5 },
        { x: -0.6, z: -5 },
        // The front room, where the two meet.
        { x: 0, z: 3.4 },
        { x: -0.8, z: -2.6 },
        { x: -7, z: -1.6 },
      ],
    },
    spawn: { x: -8, z: 5 },
    floors: [
      { x: -6, z: 4.5, w: 8, d: 5, colors: [0xffd9a0, 0xffcb85] },
      { x: 4, z: 4.5, w: 12, d: 5, colors: [0xffffff, 0xffd1d1] },
      { x: -7, z: -2.5, w: 6, d: 9, colors: [0xe2d4ff, 0xd2bfff] },
      { x: -0.5, z: -2.5, w: 7, d: 9, colors: [0xc9f2d0, 0xb0e8ba] },
      { x: 6.5, z: -0.25, w: 7, d: 4.5, colors: [0xbfeaff, 0xa3dcf7] },
      { x: 6.5, z: -4.75, w: 7, d: 4.5, colors: [0xffffff, 0xcfd8ff] },
    ],
    rugs: [
      { x: -6, z: 4.4, w: 3, d: 2.2, color: 0x58d64a },
      { x: -0.8, z: -3.6, w: 2.6, d: 2.6, color: 0xff9f1c },
      { x: 7, z: -0.4, w: 2.6, d: 2, color: 0x9b7bff },
      { x: 1.2, z: 4.2, w: 3, d: 1.8, color: 0x4dabf7 },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Between the front and the back, with three doorways.
      { x: -8.95, z: 2, w: 2.1, d: 0.3 },
      { x: -3.5, z: 2, w: 5.2, d: 0.3 },
      { x: 3.75, z: 2, w: 5.7, d: 0.3 },
      { x: 9.2, z: 2, w: 1.6, d: 0.3 },
      // Between the front rooms, with a doorway.
      { x: -2, z: 2.875, w: 0.3, d: 1.45 },
      { x: -2, z: 6.2, w: 0.3, d: 1.6 },
      // Both sides of the big room at the back, with a doorway each.
      { x: -4, z: -5.2, w: 0.3, d: 3.6 },
      { x: -4, z: 0.125, w: 0.3, d: 3.45 },
      { x: 3, z: -6.4, w: 0.3, d: 1.2 },
      { x: 3, z: -1.075, w: 0.3, d: 5.85 },
      // Between the two rooms on the right, with a doorway.
      { x: 4.825, z: -2.5, w: 3.35, d: 0.3 },
      { x: 9.15, z: -2.5, w: 1.7, d: 0.3 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 9.4, z: 2.8, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 9.4, z: 5.2, w: 1.2, h: 0.9, d: 3.6, color: 0xff9f6b },
      // Steps to climb in the back right room.
      { x: 9.3, z: -6.3, w: 1.2, h: 0.8, d: 1.2, color: 0xffd43b },
      { x: 9.3, z: -5.1, w: 1.2, h: 1.5, d: 1.2, color: 0xff7eb6 },
    ],
    exit: { x: -8, z: 7.15, turn: 2 },
    furniture: [
      { type: 'table', x: -4.4, z: 2.9 },
      { type: 'table', x: 4.2, z: 5.9 },
      { type: 'table', x: 1.6, z: -1.2 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -9.45, z: 3.4, turn: 1 },
      { type: 'wardrobe', x: -4, z: 6.55, turn: 2 },
      { type: 'sofa', x: 0.4, z: 6.45, turn: 2 },
      { type: 'wardrobe', x: 3.8, z: 2.6 },
      { type: 'wardrobe', x: 9.5, z: -0.6, turn: 3 },
      { type: 'bed', x: 4.1, z: 0.6, turn: 2 },
      { type: 'wardrobe', x: 5, z: -6.55 },
      { type: 'sofa', x: 0.8, z: -6.45 },
      { type: 'wardrobe', x: -3.35, z: 0.4, turn: 1 },
      { type: 'wardrobe', x: 2.35, z: 0.9, turn: 3 },
      { type: 'bed', x: -8.9, z: -5.7 },
      { type: 'wardrobe', x: -4.65, z: 0.4, turn: 3 },
    ],
    messes: [
      { type: 'books', x: -4.4, y: 0.8, z: 3.1, spill: { x: -4.4, z: 4.4 } },
      { type: 'juice', x: 4.2, y: 0.8, z: 5.7, spill: { x: 4.2, z: 4.4 } },
      { type: 'books', x: 1.4, y: 0.8, z: -1.4, spill: { x: 1.2, z: -2.7 } },
    ],
    patrol: [
      { x: 6.8, z: -4.6 },
      { x: 7.2, z: 0.2 },
      { x: 6.4, z: 4 },
      { x: 1.2, z: 4.2 },
      { x: 6.6, z: 3.8 },
      { x: 6.8, z: -0.4 },
    ],
    diamonds: [
      { x: -1.3, z: 2.8 },
      { x: 2.4, z: 6.2 },
      { x: 9.4, y: 0.9, z: 5 },
      { x: 9.2, z: 1.2 },
      { x: 9.3, y: 1.5, z: -5.1 },
      { x: 3.8, z: -3.2 },
      { x: -3.3, z: -6.2 },
      { x: -9.2, z: 1.1 },
    ],
  },

  // House 11: two storeys, with the stairs at the back of the hall.
  {
    intro: 'stairs',
    difficulty: 3,
    targetSeconds: 130,
    ground: 0x8fd460,
    wallColor: 0xfdf0c8,
    homeowner: { patrolSpeed: 1.8, clothes: 0x4d96ff, hat: 0xff8a3d },
    spawn: { x: -6.5, z: 4 },
    floors: [
      { x: -4.5, z: 3, w: 9, d: 6, colors: [0xffd9a0, 0xffcb85] },
      { x: -4.5, z: -3, w: 9, d: 6, colors: [0xc9f2d0, 0xb0e8ba] },
      { x: 4.5, z: 0, w: 9, d: 12, colors: [0xffffff, 0xffd1d1] },
    ],
    rugs: [
      { x: -6, z: 2.6, w: 3, d: 2, color: 0x4dabf7 },
      { x: -3.6, z: -2.4, w: 3, d: 1.8, color: 0xff9f1c },
      { x: 4.4, z: 2.6, w: 3, d: 2.4, color: 0x9b7bff },
    ],
    walls: [
      { x: 0, z: -6.15, w: 18.6, d: 0.3 },
      { x: 0, z: 6.15, w: 18.6, d: 0.3 },
      { x: -9.15, z: 0, w: 0.3, d: 12 },
      { x: 9.15, z: 0, w: 0.3, d: 12 },
      // Between the living room and the hall, with a doorway.
      { x: -7.25, z: 0, w: 3.5, d: 0.3 },
      { x: -1.825, z: 0, w: 3.35, d: 0.3 },
      // The kitchen on the right, with two doorways.
      { x: 0, z: -4.75, w: 0.3, d: 2.5 },
      { x: 0, z: 0.5, w: 0.3, d: 4 },
      { x: 0, z: 5.25, w: 0.3, d: 1.5 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 8.4, z: -5, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 8.4, z: -2.6, w: 1.2, h: 0.9, d: 3.6, color: 0xff9f6b },
    ],
    exit: { x: -6.5, z: 6.15, turn: 2 },
    stairs: { x: -4.5, z: -5.3, turn: 1 },
    furniture: [
      { type: 'table', x: -3, z: 4.8 },
      { type: 'table', x: 4.4, z: -2.2 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -8.45, z: 1.6, turn: 1 },
      { type: 'wardrobe', x: -0.6, z: 1.4, turn: 3 },
      { type: 'wardrobe', x: -8.55, z: -1.4, turn: 1 },
      { type: 'wardrobe', x: 0.6, z: 0.8, turn: 1 },
      { type: 'sofa', x: 4, z: 5.45, turn: 2 },
      { type: 'wardrobe', x: 3, z: -5.55 },
    ],
    messes: [
      { type: 'juice', x: -3, y: 0.8, z: 4.6, spill: { x: -3, z: 3.3 } },
      { type: 'books', x: 4.4, y: 0.8, z: -2, spill: { x: 4.4, z: -0.6 } },
    ],
    diamonds: [
      { x: -1, z: 5.2 },
      { x: -7.9, z: -5 },
      { x: 8.4, y: 0.9, z: -2 },
      { x: 7.6, z: 4.8 },
    ],
    upstairs: {
      floors: [
        { x: -5, z: -3, w: 8, d: 6, colors: [0xe2d4ff, 0xd2bfff] },
        { x: -5, z: 3, w: 8, d: 6, colors: [0xbfeaff, 0xa3dcf7] },
        { x: 4, z: 3, w: 10, d: 6, colors: [0xffffff, 0xcfd8ff] },
        { x: 4, z: -3, w: 10, d: 6, colors: [0xffd9a0, 0xffcb85] },
      ],
      rugs: [
        { x: -4, z: -2.4, w: 3, d: 1.8, color: 0xffd43b },
        { x: -4.6, z: 2.4, w: 3, d: 2, color: 0xff7eb6 },
        { x: 4.4, z: 2.8, w: 3.4, d: 2.2, color: 0x58d64a },
        { x: 5, z: -2.4, w: 3, d: 2, color: 0x4dabf7 },
      ],
      walls: [
        { x: 0, z: -6.15, w: 18.6, d: 0.3 },
        { x: 0, z: 6.15, w: 18.6, d: 0.3 },
        { x: -9.15, z: 0, w: 0.3, d: 12 },
        { x: 9.15, z: 0, w: 0.3, d: 12 },
        // Between the landing and the bedroom, with a doorway.
        { x: -8.5, z: 0, w: 1, d: 0.3 },
        { x: -3.575, z: 0, w: 4.85, d: 0.3 },
        // Left and right side, with two doorways.
        { x: -1, z: -4.75, w: 0.3, d: 2.5 },
        { x: -1, z: 0.75, w: 0.3, d: 4.5 },
        { x: -1, z: 5.5, w: 0.3, d: 1 },
        // Between the playroom and the study, with a doorway.
        { x: 2.075, z: 0, w: 5.85, d: 0.3 },
        { x: 8, z: 0, w: 2, d: 0.3 },
      ],
      blocks: [
        // Steps to climb in the study.
        { x: 7.1, z: -5.4, w: 1.2, h: 0.8, d: 1.2, color: 0x58d64a },
        { x: 8.4, z: -5.4, w: 1.2, h: 1.5, d: 1.2, color: 0xff7eb6 },
      ],
      furniture: [
        { type: 'table', x: -3.6, z: 5.1 },
        { type: 'table', x: 0.6, z: -5.2 },
      ],
      hidingSpots: [
        { type: 'wardrobe', x: -2.2, z: -0.6, turn: 2 },
        { type: 'bed', x: -7.7, z: 4.7, turn: 2 },
        { type: 'wardrobe', x: -1.6, z: 1.2, turn: 3 },
        { type: 'wardrobe', x: 0.6, z: 0.6 },
        { type: 'sofa', x: 3, z: 5.45, turn: 2 },
        { type: 'wardrobe', x: 8.55, z: 1.6, turn: 3 },
        { type: 'bed', x: 4, z: -4.7 },
        { type: 'wardrobe', x: 8.55, z: -2.4, turn: 3 },
      ],
      messes: [
        { type: 'books', x: -3.6, y: 0.8, z: 4.9, spill: { x: -3.6, z: 3.6 } },
        { type: 'juice', x: 0.6, y: 0.8, z: -5, spill: { x: 0.8, z: -3.7 } },
      ],
      diamonds: [
        { x: -5.8, z: 5.3 },
        { x: -1.8, z: -5.2 },
        { x: 8.2, z: 5.2 },
        { x: 8.4, y: 1.5, z: -5.4 },
      ],
    },
    // Once round the kitchen and the hall, and then once round upstairs.
    patrol: [
      { x: 5, z: 2.4 },
      { x: 2.4, z: -2.6 },
      { x: -3.6, z: -2.4 },
      { x: -5.6, z: -2.2, storey: 1 },
      { x: -5, z: 2.2, storey: 1 },
      { x: 3, z: 3, storey: 1 },
      { x: 6, z: -2, storey: 1 },
      { x: 0.8, z: -2.6, storey: 1 },
      { x: -3.6, z: -2.6 },
      { x: 2.6, z: -0.8 },
    ],
  },

  // House 12: neighbours. One person lives in each half, and two doorways join the
  // halves. Both rounds take about as long, so the two keep meeting at the doorway
  // at the back, and the one at the front is free while they chat.
  {
    intro: 'neighbours',
    difficulty: 2,
    targetSeconds: 90,
    ground: 0x7ed957,
    wallColor: 0xe6f0ff,
    homeowner: { patrolSpeed: 1.35, clothes: 0x9b7bff, hat: 0xffc21a },
    secondHomeowner: {
      patrolSpeed: 1.6,
      clothes: 0xff9f43,
      hat: 0x2fbf8f,
      patrol: [
        { x: 7, z: -3.6 },
        { x: 7, z: 2.8 },
        { x: 2, z: 3 },
        // The doorway at the back, where the two meet.
        { x: 1, z: -3.4 },
      ],
    },
    spawn: { x: -8, z: 4 },
    floors: [
      { x: -5, z: 3.25, w: 10, d: 5.5, colors: [0xffd9a0, 0xffcb85] },
      { x: -5, z: -2.75, w: 10, d: 6.5, colors: [0xe2d4ff, 0xd2bfff] },
      { x: 5, z: 2.75, w: 10, d: 6.5, colors: [0xffffff, 0xffd1d1] },
      { x: 5, z: -3.25, w: 10, d: 5.5, colors: [0xc9f2d0, 0xb0e8ba] },
    ],
    rugs: [
      { x: -6.4, z: 3.2, w: 3, d: 2, color: 0x4dabf7 },
      { x: -4.6, z: -3, w: 3.4, d: 2.2, color: 0xff7eb6 },
      { x: 5, z: 2.6, w: 3, d: 2.2, color: 0x58d64a },
      { x: 6.2, z: -2.6, w: 2.6, d: 1.8, color: 0xff9f1c },
    ],
    walls: [
      { x: 0, z: -6.15, w: 20.6, d: 0.3 },
      { x: 0, z: 6.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 12 },
      { x: 10.15, z: 0, w: 0.3, d: 12 },
      // Between the two halves, with a doorway at the front and one at the back.
      { x: 0, z: -5.125, w: 0.3, d: 1.75 },
      { x: 0, z: 0, w: 0.3, d: 5.1 },
      { x: 0, z: 5.125, w: 0.3, d: 1.75 },
      // Front and back of the left half, with two doorways.
      { x: -9.425, z: 0.5, w: 1.15, d: 0.3 },
      { x: -5, z: 0.5, w: 4.3, d: 0.3 },
      { x: -0.65, z: 0.5, w: 1, d: 0.3 },
      // Front and back of the right half, with two doorways.
      { x: 0.75, z: -0.5, w: 1.2, d: 0.3 },
      { x: 4.8, z: -0.5, w: 3.5, d: 0.3 },
      { x: 9.125, z: -0.5, w: 1.75, d: 0.3 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 9.4, z: 5.2, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 9.4, z: 3, w: 1.2, h: 0.9, d: 3.2, color: 0xff9f6b },
      // Steps to climb in the back left room.
      { x: -9.3, z: -5.3, w: 1.2, h: 0.8, d: 1.2, color: 0xffd43b },
      { x: -8.1, z: -5.3, w: 1.2, h: 1.5, d: 1.2, color: 0x4dabf7 },
    ],
    exit: { x: -8, z: 6.15, turn: 2 },
    furniture: [
      { type: 'table', x: -4.6, z: 4.9 },
      { type: 'table', x: 4.4, z: -5.2 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -9.45, z: 2.2, turn: 1 },
      { type: 'wardrobe', x: -4.2, z: 1.1 },
      { type: 'wardrobe', x: -5, z: -0.1, turn: 2 },
      { type: 'wardrobe', x: -9.5, z: -2.8, turn: 1 },
      { type: 'sofa', x: -4, z: -5.45 },
      { type: 'wardrobe', x: 0.6, z: -1.5, turn: 1 },
      { type: 'wardrobe', x: 4.8, z: -1.1, turn: 2 },
      { type: 'bed', x: 8.9, z: -4.6 },
      { type: 'wardrobe', x: 4.8, z: 0.1 },
      { type: 'sofa', x: 3.4, z: 5.45, turn: 2 },
    ],
    messes: [
      { type: 'juice', x: -4.6, y: 0.8, z: 4.7, spill: { x: -4.6, z: 3.4 } },
      { type: 'books', x: 4.4, y: 0.8, z: -5, spill: { x: 4.4, z: -3.7 } },
    ],
    patrol: [
      { x: -7, z: -3.4 },
      { x: -5.2, z: -1.4 },
      { x: -1.9, z: 2.6 },
      // The other side of the same doorway.
      { x: -1, z: -3.4 },
    ],
    diamonds: [
      { x: -1.2, z: 5.2 },
      { x: -8.1, y: 1.5, z: -5.3 },
      { x: -9.2, z: -1.2 },
      { x: 9.4, y: 0.9, z: 3 },
      { x: 6.4, z: 5.2 },
      { x: 1.1, z: 0.6 },
      { x: 9.1, z: -1.6 },
    ],
  },

  // House 13: follow the leader. Both walk the same ring round the room in the
  // middle, always on opposite sides, so there is a gap behind each of them. The
  // corners are the only stops: that keeps the two in step in every mode.
  {
    intro: 'ring',
    difficulty: 3,
    targetSeconds: 120,
    ground: 0x5fcf8a,
    wallColor: 0xffe3ec,
    homeowner: { patrolSpeed: 1.6, clothes: 0x58c26a, hat: 0x7a5cf0 },
    secondHomeowner: {
      patrolSpeed: 1.6,
      clothes: 0xffd166,
      hat: 0xff5d8f,
      patrol: [
        { x: -7.2, z: 1.3 },
        { x: -7.2, z: -5 },
        { x: 7.2, z: -5 },
        { x: 7.2, z: 1.3 },
      ],
    },
    spawn: { x: -8, z: 5 },
    floors: [
      { x: -5.5, z: 5, w: 9, d: 4, colors: [0xffd9a0, 0xffcb85] },
      { x: 4.5, z: 5, w: 11, d: 4, colors: [0xffffff, 0xffd1d1] },
      { x: -7.25, z: -2, w: 5.5, d: 10, colors: [0xbfeaff, 0xa3dcf7] },
      { x: 7.25, z: -2, w: 5.5, d: 10, colors: [0xc9f2d0, 0xb0e8ba] },
      { x: 0, z: -5.1, w: 9, d: 3.8, colors: [0xe2d4ff, 0xd2bfff] },
      { x: 0, z: 1.4, w: 9, d: 3.2, colors: [0xffffff, 0xcfd8ff] },
      { x: 0, z: -1.7, w: 9, d: 3, colors: [0xfff0b8, 0xffe38a] },
    ],
    rugs: [
      { x: -6, z: 5, w: 3, d: 2, color: 0x9b7bff },
      { x: -0.4, z: -1.7, w: 3, d: 1.6, color: 0xff7eb6 },
      { x: 0, z: 1.3, w: 5, d: 1.4, color: 0x4dabf7 },
      { x: 0, z: -4.8, w: 5, d: 1.4, color: 0xff9f1c },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Between the front rooms and the ring, with two doorways. The left one is far
      // from the front door, so that nobody looks in at the player there.
      { x: -7.25, z: 3, w: 5.5, d: 0.3 },
      { x: 1.4, z: 3, w: 8.2, d: 0.3 },
      { x: 8.65, z: 3, w: 2.7, d: 0.3 },
      // Between the front rooms, with a doorway.
      { x: -1, z: 3.675, w: 0.3, d: 1.05 },
      { x: -1, z: 6.45, w: 0.3, d: 1.1 },
      // The room in the middle, with a doorway at the back and one at the front.
      { x: -3.75, z: -3.2, w: 1.8, d: 0.3 },
      { x: 1.75, z: -3.2, w: 5.8, d: 0.3 },
      { x: -1.75, z: -0.2, w: 5.8, d: 0.3 },
      { x: 3.75, z: -0.2, w: 1.8, d: 0.3 },
      { x: -4.5, z: -1.7, w: 0.3, d: 2.7 },
      { x: 4.5, z: -1.7, w: 0.3, d: 2.7 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 9.4, z: 6.4, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 9.4, z: 4.5, w: 1.2, h: 0.9, d: 2.6, color: 0xff9f6b },
      // Steps to climb in the back left corner.
      { x: -9.3, z: -6.3, w: 1.2, h: 0.8, d: 1.2, color: 0xff7eb6 },
      { x: -9.3, z: -5.1, w: 1.2, h: 1.5, d: 1.2, color: 0xffd43b },
    ],
    exit: { x: -8, z: 7.15, turn: 2 },
    furniture: [
      { type: 'table', x: 2, z: 5.6 },
      { type: 'table', x: 1.6, z: -6.3 },
      { type: 'table', x: 9.3, z: -1.8, turn: 1 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -3.4, z: 6.45, turn: 2 },
      { type: 'wardrobe', x: 5, z: 6.55, turn: 2 },
      { type: 'wardrobe', x: -9.5, z: -0.6, turn: 1 },
      { type: 'sofa', x: -5.2, z: -1.7, turn: 3 },
      { type: 'wardrobe', x: -3.6, z: -6.55 },
      { type: 'wardrobe', x: 5, z: -6.55 },
      { type: 'wardrobe', x: 5.1, z: -1.7, turn: 1 },
      { type: 'bed', x: 9, z: 1.6, turn: 2 },
      { type: 'wardrobe', x: -1.2, z: 2.4, turn: 2 },
      { type: 'wardrobe', x: 3.9, z: -1.7, turn: 3 },
    ],
    messes: [
      { type: 'juice', x: 2, y: 0.8, z: 5.4, spill: { x: 2, z: 4.1 } },
      { type: 'books', x: 1.6, y: 0.8, z: -6.1, spill: { x: 1.6, z: -4.8 } },
      { type: 'juice', x: 9.1, y: 0.8, z: -1.8, spill: { x: 7.8, z: -1.8 } },
    ],
    // The same corners in the same order, from the opposite one.
    patrol: [
      { x: 7.2, z: -5 },
      { x: 7.2, z: 1.3 },
      { x: -7.2, z: 1.3 },
      { x: -7.2, z: -5 },
    ],
    diamonds: [
      { x: 0.2, z: 6.3 },
      { x: 9.4, y: 0.9, z: 4.4 },
      { x: -9.2, z: 2.1 },
      { x: -9.3, y: 1.5, z: -5.1 },
      { x: -3.7, z: -1.7 },
      { x: -0.6, z: -6.3 },
      { x: 9.2, z: -6.2 },
      { x: 3.8, z: 0.5 },
    ],
  },

  // House 14: two people at night. Their rounds share the big room in the middle,
  // where they meet and chat. With the light off there, both see so little that the
  // player can sneak past the two of them.
  {
    intro: 'night-two',
    night: true,
    difficulty: 3,
    targetSeconds: 120,
    ground: 0x3f9d6b,
    wallColor: 0xd6f0ee,
    homeowner: { patrolSpeed: 1.5, clothes: 0xff7eb6, hat: 0x4dabf7 },
    secondHomeowner: {
      patrolSpeed: 1.65,
      clothes: 0x2fbf8f,
      hat: 0xff9f1c,
      patrol: [
        { x: 7, z: 2.8 },
        // The other side of the room in the middle.
        { x: 1, z: 1.4 },
        { x: 1.6, z: -5 },
        { x: 7, z: -4 },
      ],
    },
    spawn: { x: -8, z: 5 },
    floors: [
      { x: -7, z: 4, w: 6, d: 6, colors: [0xffd9a0, 0xffcb85], lightSwitch: { x: -5, z: 1.15 } },
      { x: -7, z: -3, w: 6, d: 8, colors: [0xc9f2d0, 0xb0e8ba], lightSwitch: { x: -6.4, z: -7 } },
      { x: 0, z: 2, w: 8, d: 10, colors: [0xbfeaff, 0xa3dcf7], lightSwitch: { x: -2.2, z: -2.85 } },
      { x: 0, z: -5, w: 8, d: 4, colors: [0xffffff, 0xcfd8ff], lightSwitch: { x: 0, z: -7 } },
      { x: 7, z: -4, w: 6, d: 6, colors: [0xe2d4ff, 0xd2bfff], lightSwitch: { x: 6.4, z: -7 } },
      { x: 7, z: 3, w: 6, d: 8, colors: [0xffffff, 0xffd1d1], lightSwitch: { x: 5.2, z: -0.85 } },
    ],
    rugs: [
      { x: -7, z: 4, w: 2.6, d: 2, color: 0x4dabf7 },
      { x: -7, z: -2.6, w: 2.4, d: 2.4, color: 0xffd43b },
      { x: 0, z: 2, w: 3.6, d: 3, color: 0xff7eb6 },
      { x: 7, z: -3.8, w: 2.6, d: 2, color: 0x58d64a },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Right side of the left rooms, with three doorways.
      { x: -4, z: -6.45, w: 0.3, d: 1.1 },
      { x: -4, z: -3.2, w: 0.3, d: 1.6 },
      { x: -4, z: 1.5, w: 0.3, d: 3.8 },
      { x: -4, z: 6.15, w: 0.3, d: 1.7 },
      // Left side of the right rooms, with two doorways.
      { x: 4, z: -6.45, w: 0.3, d: 1.1 },
      { x: 4, z: -1.7, w: 0.3, d: 4.6 },
      { x: 4, z: 4.75, w: 0.3, d: 4.5 },
      // Between the left rooms, with a doorway.
      { x: -8.95, z: 1, w: 2.1, d: 0.3 },
      { x: -5.075, z: 1, w: 1.85, d: 0.3 },
      // Behind the room in the middle, with a doorway.
      { x: -2.425, z: -3, w: 2.85, d: 0.3 },
      { x: 2.425, z: -3, w: 2.85, d: 0.3 },
      // Between the right rooms, with a doorway.
      { x: 5.175, z: -1, w: 2.05, d: 0.3 },
      { x: 9.05, z: -1, w: 1.9, d: 0.3 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 9.4, z: 6.4, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 9.4, z: 4.2, w: 1.2, h: 0.9, d: 3.2, color: 0xff9f6b },
      // Steps to climb in the back right room.
      { x: 9.4, z: -5.2, w: 1.2, h: 0.8, d: 1.2, color: 0xffd43b },
      { x: 9.4, z: -6.4, w: 1.2, h: 1.5, d: 1.2, color: 0x4dabf7 },
    ],
    exit: { x: -8, z: 7.15, turn: 2 },
    furniture: [
      { type: 'table', x: -5.1, z: 6.3 },
      { type: 'table', x: 1.8, z: 6.3 },
      { type: 'table', x: 7, z: 6.3 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -9.45, z: 3, turn: 1 },
      { type: 'bed', x: -9, z: -5.6 },
      { type: 'wardrobe', x: -9.5, z: -0.6, turn: 1 },
      { type: 'wardrobe', x: -4.6, z: -3.2, turn: 3 },
      { type: 'sofa', x: -1.4, z: 6.45, turn: 2 },
      { type: 'wardrobe', x: -3.4, z: 1.6, turn: 1 },
      { type: 'wardrobe', x: 2.7, z: -2.4 },
      { type: 'wardrobe', x: -2.4, z: -6.55 },
      { type: 'sofa', x: 2.4, z: -6.45 },
      { type: 'wardrobe', x: 4.6, z: -2.6, turn: 1 },
      { type: 'wardrobe', x: 4.6, z: 3.7, turn: 1 },
      { type: 'bed', x: 9, z: 0.6 },
    ],
    messes: [
      { type: 'books', x: -5.1, y: 0.8, z: 6.1, spill: { x: -5.4, z: 4.7 } },
      { type: 'juice', x: 1.8, y: 0.8, z: 6.1, spill: { x: 1.8, z: 4.8 } },
      { type: 'juice', x: 7, y: 0.8, z: 6.1, spill: { x: 7, z: 4.8 } },
    ],
    // The front left room is safe, but every other room is visited.
    patrol: [
      { x: -1.6, z: -5 },
      { x: -1, z: 1.2 },
      { x: -6.6, z: -0.8 },
      { x: -7, z: -4.6 },
    ],
    diamonds: [
      { x: -4.8, z: 0.2 },
      { x: 0.4, z: 6.3 },
      { x: 3.3, z: 6.2 },
      { x: 3.3, z: -3.8 },
      { x: 4.8, z: -6.2 },
      { x: 9.4, y: 1.5, z: -6.4 },
      { x: 9.4, y: 0.9, z: 3.6 },
      { x: 4.8, z: 6.2 },
    ],
  },

  // House 15: two people on two storeys. One lives downstairs and the other
  // upstairs, and now and then each of them visits the other storey. The stairs are
  // in the middle, with a way round them on both storeys.
  {
    intro: 'two-floors',
    difficulty: 3,
    targetSeconds: 150,
    ground: 0x74d680,
    wallColor: 0xffe3ec,
    homeowner: { patrolSpeed: 1.6, clothes: 0x58c26a, hat: 0xff5d8f },
    secondHomeowner: {
      patrolSpeed: 1.5,
      clothes: 0xffb52e,
      hat: 0x7a5cff,
      // Twice round upstairs, and then a visit to the hall downstairs.
      patrol: [
        { x: 6.6, z: 3, storey: 1 },
        { x: 6.6, z: -4, storey: 1 },
        { x: -6.4, z: -4, storey: 1 },
        { x: -6.4, z: 3.4, storey: 1 },
        { x: 0, z: 4, storey: 1 },
        { x: 6.6, z: 3, storey: 1 },
        { x: 6.6, z: -4, storey: 1 },
        { x: 0.6, z: 3.4 },
        { x: -6.4, z: -4, storey: 1 },
        { x: -6.4, z: 3.4, storey: 1 },
        { x: 0, z: 4, storey: 1 },
      ],
    },
    spawn: { x: -8, z: 5 },
    floors: [
      { x: -6.5, z: 3.5, w: 7, d: 7, colors: [0xffd9a0, 0xffcb85] },
      { x: -6.5, z: -3.5, w: 7, d: 7, colors: [0xe2d4ff, 0xd2bfff] },
      { x: 0, z: 0, w: 6, d: 14, colors: [0xbfeaff, 0xa3dcf7] },
      { x: 6.5, z: 3.5, w: 7, d: 7, colors: [0xffffff, 0xffd1d1] },
      { x: 6.5, z: -3.5, w: 7, d: 7, colors: [0xc9f2d0, 0xb0e8ba] },
    ],
    rugs: [
      { x: -6.8, z: 3.4, w: 2.8, d: 2.2, color: 0xff7eb6 },
      { x: -6.4, z: -3.8, w: 2.6, d: 2.2, color: 0xffd43b },
      { x: 0, z: 3.4, w: 3, d: 2.6, color: 0x4dabf7 },
      { x: 6.4, z: -3.8, w: 2.8, d: 2.2, color: 0xff9f1c },
    ],
    walls: [
      { x: 0, z: -7.15, w: 20.6, d: 0.3 },
      { x: 0, z: 7.15, w: 20.6, d: 0.3 },
      { x: -10.15, z: 0, w: 0.3, d: 14 },
      { x: 10.15, z: 0, w: 0.3, d: 14 },
      // Left side of the hall, with two doorways.
      { x: -3, z: -6.3, w: 0.3, d: 1.4 },
      { x: -3, z: -0.8, w: 0.3, d: 6 },
      { x: -3, z: 5.6, w: 0.3, d: 2.8 },
      // Right side of the hall, with two doorways.
      { x: 3, z: -6.3, w: 0.3, d: 1.4 },
      { x: 3, z: -1.2, w: 0.3, d: 5.2 },
      { x: 3, z: 5.2, w: 0.3, d: 3.6 },
      // Between the left rooms, with a doorway.
      { x: -8.8, z: 0, w: 2.4, d: 0.3 },
      { x: -4.425, z: 0, w: 2.55, d: 0.3 },
      // Between the right rooms, with a doorway.
      { x: 4.425, z: 0, w: 2.55, d: 0.3 },
      { x: 8.8, z: 0, w: 2.4, d: 0.3 },
    ],
    blocks: [
      // Fridge and kitchen counter.
      { x: 9.4, z: 6.4, w: 1.2, h: 2, d: 1.2, color: 0x63d2c6 },
      { x: 9.4, z: 4, w: 1.2, h: 0.9, d: 3.6, color: 0xff9f6b },
    ],
    exit: { x: -8, z: 7.15, turn: 2 },
    stairs: { x: 0, z: -3.2 },
    furniture: [
      { type: 'table', x: -4.6, z: 6.3 },
      { type: 'table', x: 6.2, z: 6.3 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -9.45, z: 2, turn: 1 },
      { type: 'wardrobe', x: -3.6, z: 1, turn: 3 },
      { type: 'bed', x: -9, z: -5.6 },
      { type: 'wardrobe', x: -3.6, z: -1.4, turn: 3 },
      { type: 'sofa', x: 0, z: 6.45, turn: 2 },
      { type: 'wardrobe', x: 2.4, z: 0, turn: 3 },
      { type: 'wardrobe', x: 3.6, z: 4.4, turn: 1 },
      { type: 'wardrobe', x: 9.5, z: -1.4, turn: 3 },
      { type: 'sofa', x: 5, z: -6.45 },
    ],
    messes: [
      { type: 'books', x: -4.6, y: 0.8, z: 6.1, spill: { x: -4.8, z: 4.7 } },
      { type: 'juice', x: 6.2, y: 0.8, z: 6.1, spill: { x: 6.2, z: 4.8 } },
    ],
    diamonds: [
      { x: -9.2, z: -1 },
      { x: 2.2, z: 6.2 },
      { x: 9.4, y: 0.9, z: 3 },
      { x: 9.2, z: -6.2 },
    ],
    upstairs: {
      floors: [
        { x: -6.5, z: -3.5, w: 7, d: 7, colors: [0xffffff, 0xcfd8ff] },
        { x: -6.5, z: 3.5, w: 7, d: 7, colors: [0xffd9a0, 0xffcb85] },
        { x: 0, z: -3, w: 6, d: 8, colors: [0xc9f2d0, 0xb0e8ba] },
        { x: 0, z: 4, w: 6, d: 6, colors: [0xe2d4ff, 0xd2bfff] },
        { x: 6.5, z: 3, w: 7, d: 8, colors: [0xbfeaff, 0xa3dcf7] },
        { x: 6.5, z: -4, w: 7, d: 6, colors: [0xffffff, 0xffd1d1] },
      ],
      rugs: [
        { x: -6.4, z: -3.8, w: 2.6, d: 2.2, color: 0xff9f1c },
        { x: -6.4, z: 3.4, w: 2.8, d: 2.2, color: 0x4dabf7 },
        { x: 0, z: 4, w: 2.6, d: 2.2, color: 0xffd43b },
        { x: 6.6, z: 3, w: 3, d: 2.6, color: 0x58d64a },
      ],
      walls: [
        { x: 0, z: -7.15, w: 20.6, d: 0.3 },
        { x: 0, z: 7.15, w: 20.6, d: 0.3 },
        { x: -10.15, z: 0, w: 0.3, d: 14 },
        { x: 10.15, z: 0, w: 0.3, d: 14 },
        // Left side of the landing and the reading room, with two doorways.
        { x: -3, z: -6.7, w: 0.3, d: 0.6 },
        { x: -3, z: -0.7, w: 0.3, d: 7.4 },
        { x: -3, z: 5.9, w: 0.3, d: 2.2 },
        // Right side of them, with two doorways.
        { x: 3, z: -6.7, w: 0.3, d: 0.6 },
        { x: 3, z: -0.7, w: 0.3, d: 7.4 },
        { x: 3, z: 5.9, w: 0.3, d: 2.2 },
        // Between the landing and the reading room, with a doorway.
        { x: -1.925, z: 1, w: 1.85, d: 0.3 },
        { x: 1.925, z: 1, w: 1.85, d: 0.3 },
        // Between the left rooms, with a doorway.
        { x: -8.8, z: 0, w: 2.4, d: 0.3 },
        { x: -4.425, z: 0, w: 2.55, d: 0.3 },
        // Between the right rooms, with a doorway.
        { x: 4.425, z: -1, w: 2.55, d: 0.3 },
        { x: 8.8, z: -1, w: 2.4, d: 0.3 },
      ],
      blocks: [
        // Steps to climb in the playroom.
        { x: 9.4, z: 5.2, w: 1.2, h: 0.8, d: 1.2, color: 0xffd43b },
        { x: 9.4, z: 6.4, w: 1.2, h: 1.5, d: 1.2, color: 0xff7eb6 },
      ],
      furniture: [
        { type: 'table', x: -6.4, z: 6.3 },
        { type: 'table', x: 6, z: 6.3 },
      ],
      hidingSpots: [
        { type: 'bed', x: -9, z: -5.6 },
        // Next to the diamond in the corner, where the player could get trapped.
        { type: 'wardrobe', x: -9.5, z: -2.5, turn: 1 },
        { type: 'wardrobe', x: -3.6, z: -1.6, turn: 3 },
        { type: 'bed', x: -9, z: 5.6, turn: 2 },
        { type: 'wardrobe', x: -3.6, z: 1.4, turn: 3 },
        { type: 'wardrobe', x: 2.4, z: 0, turn: 3 },
        { type: 'sofa', x: 0, z: 6.45, turn: 2 },
        { type: 'wardrobe', x: 3.6, z: 0.8, turn: 1 },
        { type: 'sofa', x: 6.4, z: -6.45 },
        { type: 'wardrobe', x: 9.5, z: -2.4, turn: 3 },
      ],
      messes: [
        { type: 'juice', x: -6.4, y: 0.8, z: 6.1, spill: { x: -6.4, z: 4.8 } },
        { type: 'books', x: 6, y: 0.8, z: 6.1, spill: { x: 6, z: 4.8 } },
      ],
      diamonds: [
        { x: -9.2, z: -1 },
        { x: -4, z: 6.2 },
        { x: 2.2, z: 6.2 },
        { x: 9.4, y: 1.5, z: 6.4 },
        { x: 9.2, z: -6.2 },
      ],
    },
    // Twice round downstairs, and then a visit to the reading room upstairs.
    patrol: [
      { x: 6.4, z: -3.6 },
      { x: 6.2, z: 2.6 },
      { x: 0.4, z: 3 },
      // Past the stairs, and not through the room with the front door.
      { x: -1.8, z: -4.6 },
      { x: -6.4, z: -3.8 },
      { x: 6.4, z: -3.6 },
      { x: 6.2, z: 2.6 },
      { x: 0, z: 3.4, storey: 1 },
      { x: 0.4, z: 3 },
      { x: -1.8, z: -4.6 },
      { x: -6.4, z: -3.8 },
    ],
  },

  // House 16: a bakery. The café is in front, with the clerk behind the counter, and the
  // only diamond is at the far end of the bakery behind it.
  {
    shop: 'bakery',
    intro: 'bakery',
    difficulty: 2,
    targetSeconds: 60,
    ground: 0x8ed957,
    wallColor: 0xffe2b0,
    homeowner: { patrolSpeed: 1.6, clothes: 0x5cc8ff, hat: 0xff7a59, isBaker: true },
    spawn: { x: -7, z: 5 },
    floors: [
      // The café, the bakery and the storeroom.
      { x: 0, z: 3.5, w: 18, d: 7, colors: [0xffffff, 0xffd9c2] },
      { x: -3.25, z: -3.5, w: 11.5, d: 7, colors: [0xfff0d0, 0xffdf9e] },
      { x: 5.75, z: -3.5, w: 6.5, d: 7, colors: [0xc9f2d0, 0xb0e8ba] },
    ],
    rugs: [
      { x: -4.6, z: 3.4, w: 3.4, d: 2.2, color: 0xff7eb6 },
      { x: -0.5, z: -1.6, w: 1.8, d: 1.4, color: 0x63d2c6 },
    ],
    walls: [
      { x: 0, z: -7.15, w: 18.6, d: 0.3 },
      { x: 0, z: 7.15, w: 18.6, d: 0.3 },
      { x: -9.15, z: 0, w: 0.3, d: 14 },
      { x: 9.15, z: 0, w: 0.3, d: 14 },
      // Behind the café, with a doorway beside the counter and one behind it.
      { x: -5.25, z: 0, w: 7.5, d: 0.3 },
      { x: 3.25, z: 0, w: 5.5, d: 0.3 },
      { x: 8.5, z: 0, w: 1, d: 0.3 },
      // Between the bakery and the storeroom, with a doorway.
      { x: 2.5, z: -6.1, w: 0.3, d: 1.8 },
      { x: 2.5, z: -1.675, w: 0.3, d: 3.05 },
    ],
    blocks: [
      // The till at the end of the counter.
      { x: 8.55, z: 2.35, w: 0.9, h: 1.2, d: 0.9, color: 0xff7a59 },
      // The table for kneading, and the one for the finest cake.
      { x: -4.4, z: -3.2, w: 2.6, h: 0.8, d: 1.2, color: 0xe0b074 },
      { x: -8.3, z: -6.3, w: 1.2, h: 0.8, d: 1.2, color: 0xff9ecb },
    ],
    exit: { x: -7, z: 7.15, turn: 2 },
    furniture: [
      { type: 'pastryCounter', x: 3.6, z: 2.35 },
      { type: 'pastryCounter', x: 6.6, z: 2.35 },
      { type: 'cafeTable', x: -3.4, z: 5.4 },
      { type: 'cafeTable', x: 0.4, z: 4.6 },
      { type: 'cafeTable', x: 4.4, z: 5.2 },
      { type: 'oven', x: -4.4, z: -6.4 },
      { type: 'oven', x: -2, z: -6.4 },
      { type: 'breadRack', x: 8.6, z: -3, turn: 3 },
    ],
    hidingSpots: [
      { type: 'sofa', x: -8.45, z: 1.8, turn: 1 },
      { type: 'breadCupboard', x: -3.4, z: 0.6 },
      { type: 'sofa', x: 7.2, z: 6.45, turn: 2 },
      { type: 'flourBin', x: -3.4, z: -0.7, turn: 2 },
      { type: 'breadCupboard', x: -8.55, z: -4.1, turn: 1 },
      { type: 'breadCupboard', x: 1.2, z: -6.55 },
      { type: 'flourBin', x: 3.3, z: -1.4, turn: 1 },
      { type: 'breadCupboard', x: 6, z: -6.55 },
    ],
    messes: [
      { type: 'juice', x: 0.4, y: 0.76, z: 4.6, spill: { x: 0.4, z: 3.3 } },
      { type: 'flour', x: -4.4, y: 0.8, z: -3, spill: { x: -4.4, z: -1.9 } },
    ],
    // Along the counter, through the storeroom to the ovens, and back.
    patrol: [
      { x: 6.9, z: 1.05 },
      { x: 5.6, z: -3.2 },
      { x: 0.2, z: -4 },
      { x: -3.4, z: -4.7 },
      { x: 2.6, z: 1.05 },
    ],
    diamonds: [{ x: -8.3, y: 0.8, z: -6.3 }],
  },
];
