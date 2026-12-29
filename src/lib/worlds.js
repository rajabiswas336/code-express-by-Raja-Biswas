// The four places the train can travel through. `big`, `mid` and `small` name the pieces of scenery
// in Scenery.jsx; a name that comes up twice is planted twice as often.
export const WORLDS = [
  {
    id: 'meadow', name: 'Meadow',
    big: ['windmill', 'pond', 'balloon', 'barn'],
    mid: ['tree', 'tree', 'apple', 'pine', 'sheep', 'tree', 'pine'],
    small: ['flower', 'grass', 'flower', 'mushroom', 'grass'],
  },
  {
    id: 'night', name: 'Night',
    big: ['camp', 'cottage', 'moonpond', 'nightmill'],
    mid: ['darktree', 'darkpine', 'darkpine', 'sleeper', 'darktree', 'darkpine'],
    small: ['firefly', 'darkgrass', 'firefly', 'darkgrass', 'mushroom'],
  },
  {
    id: 'snow', name: 'Snow',
    big: ['igloo', 'icepond', 'snowman', 'cabin'],
    mid: ['snowpine', 'snowpine', 'penguin', 'snowpine', 'rock', 'snowpine'],
    small: ['drift', 'drift', 'twig'],
  },
  {
    id: 'space', name: 'Space', density: 0.6,
    big: ['ringed', 'rocket', 'ufo', 'earth', 'astronaut'],
    mid: ['moon', 'asteroid', 'moon', 'satellite', 'asteroid', 'moon', 'asteroid'],
    small: ['star', 'star', 'spark', 'star', 'star', 'spark'],
  },
]

export const worldOf = (id) => WORLDS.find((world) => world.id === id) || WORLDS[0]
