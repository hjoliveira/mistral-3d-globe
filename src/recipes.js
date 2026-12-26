export const MODEL_RECIPES = {
  msg: {
    body: { shape: 'cylinder', radius: 0.55, height: 1.0, material: 'silver' },
    band: { radius: 0.57, height: 0.5, material: 'panel' },
    wings: [],
    dish: { radius: 0.3, offset: 0.62 },
    boxes: []
  },
  mtg: {
    body: { shape: 'box', size: [1.1, 1.0, 1.2], material: 'foil' },
    wings: [
      { side: -1, panels: 2, length: 1.5, width: 0.7 },
      { side: 1, panels: 2, length: 1.5, width: 0.7 }
    ],
    dish: { radius: 0.35, offset: 0.85 },
    boxes: [{ size: [0.6, 0.4, 0.3], position: [0, -0.55, 0.2], material: 'white' }]
  },
  metop: {
    body: { shape: 'box', size: [0.9, 1.0, 1.3], material: 'silver' },
    wings: [{ side: 1, panels: 3, length: 2.2, width: 0.6 }],
    dish: { radius: 0.22, offset: 0.8 },
    boxes: [{ size: [0.7, 0.5, 0.3], position: [0, 0, 0.8], material: 'white' }]
  },
  metopsg: {
    body: { shape: 'box', size: [1.0, 1.1, 1.4], material: 'foil' },
    wings: [{ side: 1, panels: 4, length: 2.8, width: 0.65 }],
    dish: { radius: 0.25, offset: 0.9 },
    boxes: [
      { size: [0.7, 0.5, 0.35], position: [0, 0.25, 0.85], material: 'white' },
      { size: [0.5, 0.4, 0.3], position: [0, -0.35, 0.85], material: 'silver' }
    ]
  },
  sentinel3: {
    body: { shape: 'box', size: [1.0, 1.2, 1.0], material: 'white' },
    wings: [{ side: -1, panels: 3, length: 2.0, width: 0.6 }],
    dish: { radius: 0.3, offset: 0.75 },
    boxes: [{ size: [0.6, 0.5, 0.35], position: [0.25, 0, 0.65], material: 'foil' }]
  },
  sentinel6: {
    body: { shape: 'box', size: [0.9, 0.9, 1.1], material: 'foil' },
    wings: [
      { side: -1, panels: 2, length: 1.6, width: 0.55 },
      { side: 1, panels: 2, length: 1.6, width: 0.55 }
    ],
    dish: { radius: 0.4, offset: 0.85 },
    boxes: [{ size: [0.4, 0.4, 0.3], position: [0, 0.6, 0], material: 'silver' }]
  }
};
