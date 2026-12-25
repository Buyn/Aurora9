import { shipTelemetry } from './telemetry';

export interface DialogueChoice {
  label: string;
  nextNodeId: string | null;
  actionEvent?: string;
}

export interface DialogueNode {
  id: string;
  text: string | (() => string);
  choices: DialogueChoice[];
}

export type ViewCrops4 = [
  [number, number], // 0: Front view (normalized xStart..xEnd)
  [number, number], // 1: Right profile (facing right)
  [number, number], // 2: Back view
  [number, number], // 3: Left profile (facing left)
];

export interface CrewCharacterProfile {
  id: string;
  name: string;
  role: string;
  accent: string;
  photoUrl: string;
  chromaKey: 'green' | 'magenta';
  viewCrops: ViewCrops4;
  holoTint?: string;
  startNodeId: string;
  nodes: Record<string, DialogueNode>;
}

// Verified exact column crop windows for each generated 4-view turnaround sheet
const SCARLETT_CROPS: ViewCrops4 = [
  [0.01, 0.22],
  [0.32, 0.48],
  [0.515, 0.663],
  [0.83, 0.99],
];
const ZENDAYA_CROPS: ViewCrops4 = [
  [0.02, 0.26],
  [0.32, 0.50],
  [0.54, 0.76],
  [0.79, 0.98],
];
const MARGOT_CROPS: ViewCrops4 = [
  [0.05, 0.25],
  [0.30, 0.46],
  [0.51, 0.70],
  [0.76, 0.93],
];
const AUDREY_CROPS: ViewCrops4 = [
  [0.02, 0.195],
  [0.21, 0.34],
  [0.50, 0.67],
  [0.84, 0.98],
];
const NATALIE_CROPS: ViewCrops4 = [
  [0.03, 0.23],
  [0.30, 0.45],
  [0.53, 0.72],
  [0.80, 0.95],
];
const GAL_CROPS: ViewCrops4 = [
  [0.01, 0.20],
  [0.23, 0.355],
  [0.56, 0.75],
  [0.85, 0.99],
];

export const CREW_PROFILES: Record<string, CrewCharacterProfile> = {
  // BRIDGE — First Officer (Player is the Captain!)
  scarlett: {
    id: 'scarlett',
    name: 'Scarlett Ripley',
    role: 'First Officer (XO)',
    accent: '#38bdf8',
    photoUrl: '/src/assets/images/crew_xo_scarlett_1798206881641.jpg',
    chromaKey: 'green',
    viewCrops: SCARLETT_CROPS,
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Welcome to the Bridge, Captain! Core temperature is ${Math.round(shipTelemetry.reactorTemp)} K and our course into the Aurora Nebula is steady. Your orders?`,
        choices: [
          { label: 'Give me a course and sector briefing', nextNodeId: 'route' },
          { label: 'Engage a test hyperjump pulse!', nextNodeId: 'jump', actionEvent: 'ship-hyperjump' },
          { label: 'Report on deck status and crew', nextNodeId: 'crew' },
        ],
      },
      route: {
        id: 'route',
        text: 'We are holding high orbit above the ringed gas giant Aurora-IV in the Cygnus sector. With the new full-wall bridge viewport, the entire starfield is yours to command, Captain.',
        choices: [
          { label: 'How is the crew doing today?', nextNodeId: 'crew' },
          { label: 'Fire a hyperdrive pulse right now', nextNodeId: 'jump', actionEvent: 'ship-hyperjump' },
          { label: 'Carry on, First Officer', nextNodeId: null },
        ],
      },
      jump: {
        id: 'jump',
        text: () =>
          `Hyperdrive pulse engaged, Captain! Flux surged to ${shipTelemetry.hyperFlux.toFixed(1)} TW — look out the full-wall bridge viewport as the stars streak past!`,
        choices: [
          { label: 'Impressive! What else is on deck?', nextNodeId: 'tour' },
          { label: 'Great work, I will inspect the decks', nextNodeId: null },
        ],
      },
      tour: {
        id: 'tour',
        text: 'Port side leads to our 780 m² Botanical Bio-Dome, starboard opens to the Observatory dome, and down the Main Corridor you will find the Holodeck, Crew Galley, and Reactor.',
        choices: [
          { label: 'Who is on duty in each bay?', nextNodeId: 'crew' },
          { label: 'Thank you, Scarlett', nextNodeId: null },
        ],
      },
      crew: {
        id: 'crew',
        text: 'All officers report ready, Captain: Zendaya is tending the Bio-Dome, Margot is charting stars in the Observatory, Gal is running the Reactor, and Audrey & Natalie are in the Lounge.',
        choices: [
          { label: 'Back to Bridge status', nextNodeId: 'greet' },
          { label: 'Dismissed, First Officer', nextNodeId: null },
        ],
      },
    },
  },

  // BOTANICAL BIO-DOME — Chief Botanist
  zendaya: {
    id: 'zendaya',
    name: 'Zendaya Granger',
    role: 'Chief Botanist',
    accent: '#34d399',
    photoUrl: '/src/assets/images/crew_botanist_zendaya_1798206883442.jpg',
    chromaKey: 'magenta',
    viewCrops: ZENDAYA_CROPS,
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Welcome to the Bio-Dome, Captain! Climate sits at ${shipTelemetry.gardenTemp.toFixed(1)} °C, oxygen at ${shipTelemetry.gardenO2.toFixed(1)}%, under "${shipTelemetry.getGardenMode().name}" lighting.`,
        choices: [
          { label: 'Tell me about the four park biomes', nextNodeId: 'zones' },
          { label: 'Cycle the Bio-Dome lighting spectrum', nextNodeId: 'light', actionEvent: 'ship-cycle-garden' },
          { label: 'Can I teleport up onto the hills?', nextNodeId: 'hills' },
        ],
      },
      zones: {
        id: 'zones',
        text: 'We sculpted four distinct biomes, Captain: a shaded Forest Grove to the northwest, sunlit Hydroponic Meadows, a crystal Water Lagoon with a footbridge, and high Overlook Hills!',
        choices: [
          { label: 'How does the ecosystem supply the ship?', nextNodeId: 'eco' },
          { label: 'Switch the dome lighting mode', nextNodeId: 'light', actionEvent: 'ship-cycle-garden' },
          { label: 'I will explore the park!', nextNodeId: null },
        ],
      },
      light: {
        id: 'light',
        text: () =>
          `Done, Captain! Switched to "${shipTelemetry.getGardenMode().name}". Watch the live climate monitors adjust oxygen and humidity in real time.`,
        choices: [
          { label: 'Try the next lighting preset', nextNodeId: 'light', actionEvent: 'ship-cycle-garden' },
          { label: 'Remind me about the four zones', nextNodeId: 'zones' },
          { label: 'Looks wonderful, Zendaya!', nextNodeId: null },
        ],
      },
      hills: {
        id: 'hills',
        text: 'Absolutely, Captain! Aim your teleport arc straight onto the southwest hillside or snap onto the summit bench — the panoramic view over the lagoon is incredible.',
        choices: [
          { label: 'What are we growing in the fields?', nextNodeId: 'eco' },
          { label: 'Heading up to the ridge now!', nextNodeId: null },
        ],
      },
      eco: {
        id: 'eco',
        text: 'Our five hydroponic towers along the north terrace supply fresh mint, berries, and greens for Audrey in the Galley while keeping shipboard oxygen crisp.',
        choices: [
          { label: 'Back to Bio-Dome overview', nextNodeId: 'greet' },
          { label: 'Excellent work, Zendaya!', nextNodeId: null },
        ],
      },
    },
  },

  // OBSERVATORY — Chief Astrophysicist
  margot: {
    id: 'margot',
    name: 'Margot Organa',
    role: 'Chief Astrophysicist',
    accent: '#818cf8',
    photoUrl: '/src/assets/images/crew_astro_margot_1798206884832.jpg',
    chromaKey: 'green',
    viewCrops: MARGOT_CROPS,
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Good to see you in the Observatory, Captain! The holographic orrery is tracking the "${shipTelemetry.getCurrentOrrery().name}" while we scan the gas giant's rings.`,
        choices: [
          { label: 'What is that ringed planet outside?', nextNodeId: 'planet' },
          { label: 'How do I switch star systems?', nextNodeId: 'orrery' },
          { label: 'How are the dome sensors performing?', nextNodeId: 'story' },
        ],
      },
      planet: {
        id: 'planet',
        text: 'That is Aurora-IV — an azure gas giant encircled by crystalline ice rings and a pale shepherd moon. Its gravity well makes a serene orbital anchorage.',
        choices: [
          { label: 'How do I control the orrery?', nextNodeId: 'orrery' },
          { label: 'Breathtaking view, thank you!', nextNodeId: null },
        ],
      },
      orrery: {
        id: 'orrery',
        text: 'Simply point and click directly on the glowing holographic star map in the center of the dome to cycle between Aurora System, Kepler-186, and Orion Nebula.',
        choices: [
          { label: 'Any anomalies in deep space?', nextNodeId: 'story' },
          { label: 'I will test the projection now!', nextNodeId: null },
        ],
      },
      story: {
        id: 'story',
        text: 'Zero interference, Captain. Since we rebuilt the curved dome glazing, the deep-space spectrographs are crystal clear — and the curved benches are great for stargazing.',
        choices: [
          { label: 'Return to start', nextNodeId: 'greet' },
          { label: 'Keep up the great work, Margot!', nextNodeId: null },
        ],
      },
    },
  },

  // CREW LOUNGE & GALLEY — Head Culinary Officer
  audrey: {
    id: 'audrey',
    name: 'Audrey Everdeen',
    role: 'Head Culinary Officer',
    accent: '#fbbf24',
    photoUrl: '/src/assets/images/crew_galley_audrey_1798206884741.jpg',
    chromaKey: 'green',
    viewCrops: AUDREY_CROPS,
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Welcome to the Galley, Captain! Fresh "${shipTelemetry.getCurrentDrink().name}" is pouring at ${shipTelemetry.galleyTemp.toFixed(0)} °C. Shall I brew something special for you?`,
        choices: [
          { label: 'Brew a different beverage for me!', nextNodeId: 'brew', actionEvent: 'ship-brew-drink' },
          { label: 'Where do the fresh ingredients come from?', nextNodeId: 'garden' },
          { label: 'What is the crew talking about?', nextNodeId: 'gossip' },
        ],
      },
      brew: {
        id: 'brew',
        text: () =>
          `One moment, Captain... Voilà! Serving "${shipTelemetry.getCurrentDrink().name}" — ${shipTelemetry.getCurrentDrink().desc.toLowerCase()}. Have a seat at the bar stools or booths!`,
        choices: [
          { label: 'Let us try another blend!', nextNodeId: 'brew', actionEvent: 'ship-brew-drink' },
          { label: 'Where do you get fresh mint?', nextNodeId: 'garden' },
          { label: 'Delicious, thank you Audrey!', nextNodeId: null },
        ],
      },
      garden: {
        id: 'garden',
        text: 'Straight from the Botanical Bio-Dome! Zendaya brings me freshly harvested mint leaves, citrus herbs, and berries from the hydroponic towers every morning.',
        choices: [
          { label: 'Pour me a fresh cup!', nextNodeId: 'brew', actionEvent: 'ship-brew-drink' },
          { label: 'I will visit the Bio-Dome soon', nextNodeId: null },
        ],
      },
      gossip: {
        id: 'gossip',
        text: 'Gal is convinced the fusion core can handle 120% overdrive, Natalie is cheering everyone on to explore the new Holodeck fantasy worlds, and Scarlett is proud of the new Bridge window.',
        choices: [
          { label: 'Brew another drink!', nextNodeId: 'brew', actionEvent: 'ship-brew-drink' },
          { label: 'Thanks for the update, Audrey!', nextNodeId: null },
        ],
      },
    },
  },

  // CREW LOUNGE & GALLEY — Chief Medical Officer
  natalie: {
    id: 'natalie',
    name: 'Natalie Arwen',
    role: 'Chief Medical Officer',
    accent: '#22d3ee',
    photoUrl: '/src/assets/images/crew_medic_natalie_1798206884644.jpg',
    chromaKey: 'green',
    viewCrops: NATALIE_CROPS,
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Hello, Captain! Good to catch you taking a break. Cryobay temperature is steady at ${shipTelemetry.cryoTemp.toFixed(1)} °C and all six reserve pods read completely nominal.`,
        choices: [
          { label: 'How are crew health metrics looking?', nextNodeId: 'health' },
          { label: 'How do the stasis pods operate?', nextNodeId: 'cryo' },
          { label: 'Which Galley drink do you recommend?', nextNodeId: 'tea' },
        ],
      },
      health: {
        id: 'health',
        text: () =>
          `Optimal across the board, Captain! Since the Bio-Dome oxygen stabilized at ${shipTelemetry.gardenO2.toFixed(1)}%, morale and rest quality are at an all-time high.`,
        choices: [
          { label: 'Tell me about the Cryobay', nextNodeId: 'cryo' },
          { label: 'Glad to hear it, Doctor!', nextNodeId: null },
        ],
      },
      cryo: {
        id: 'cryo',
        text: 'Through the aft airlock you will find six stasis pods monitored by Med-Drone Pulse. Click any cryo-pod to stream its live ECG waveform onto the diagnostic console.',
        choices: [
          { label: 'What is the best tea here?', nextNodeId: 'tea' },
          { label: 'I will inspect the Cryobay next', nextNodeId: null },
        ],
      },
      tea: {
        id: 'tea',
        text: 'Definitely the Garden Mint Tea! Ask Audrey or press the synthesizer switch on the counter — it is the best way to unwind after commanding the Bridge.',
        choices: [
          { label: 'Back to medical status', nextNodeId: 'greet' },
          { label: 'Thanks for the tip, Natalie!', nextNodeId: null },
        ],
      },
    },
  },

  // ENGINEERING — Chief Engineer
  gal: {
    id: 'gal',
    name: 'Gal Croft',
    role: 'Chief Engineer',
    accent: '#f59e0b',
    photoUrl: '/src/assets/images/crew_eng_gal_1798206886159.jpg',
    chromaKey: 'green',
    viewCrops: GAL_CROPS,
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Captain on deck! Hear that clean magnetic hum? The fusion core is holding ${Math.round(shipTelemetry.reactorTemp)} K at ${shipTelemetry.reactorPower.toFixed(0)}% output (${shipTelemetry.reactorMw} MW).`,
        choices: [
          { label: 'Cycle the reactor power mode!', nextNodeId: 'cycle', actionEvent: 'ship-cycle-reactor' },
          { label: 'Is the containment field completely safe?', nextNodeId: 'safety' },
          { label: 'Need espresso brought down from the Galley?', nextNodeId: 'coffee' },
        ],
      },
      cycle: {
        id: 'cycle',
        text: () =>
          `Shifting power bus to "${shipTelemetry.getReactorMode().name}", Captain! Watch the live thermal graph and counter-rotating magnetic rings respond immediately.`,
        choices: [
          { label: 'Cycle to the next power mode!', nextNodeId: 'cycle', actionEvent: 'ship-cycle-reactor' },
          { label: 'How solid is the magnetic containment?', nextNodeId: 'safety' },
          { label: 'Fine engineering, Gal!', nextNodeId: null },
        ],
      },
      safety: {
        id: 'safety',
        text: 'Rock solid, Captain! Three counter-rotating superconducting rings and a reinforced quartz shroud lock the plasma core tight even during full overdrive.',
        choices: [
          { label: 'Test another reactor mode', nextNodeId: 'cycle', actionEvent: 'ship-cycle-reactor' },
          { label: 'Good to know, carry on!', nextNodeId: null },
        ],
      },
      coffee: {
        id: 'coffee',
        text: 'I will never turn down a double Aurora Espresso, Captain! Tell Audrey I will head up to the Lounge right after this plasma calibration.',
        choices: [
          { label: 'Back to reactor report', nextNodeId: 'greet' },
          { label: 'Deal — see you on the upper deck!', nextNodeId: null },
        ],
      },
    },
  },

  // HOLODECK CASTLE — Royal Castle Guardian (4-view young model heroine)
  charlize: {
    id: 'charlize',
    name: 'Dame Charlize Targaryen',
    role: 'Royal Castle Guardian',
    accent: '#ef4444',
    photoUrl: '/src/assets/images/crew_eng_gal_1798206886159.jpg',
    chromaKey: 'green',
    viewCrops: GAL_CROPS,
    holoTint: '#ef4444',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Hail, Captain! Welcome to the gates of Aurora Keep! Look up to the skies — the ancient fire dragon is circling our battlements once again.',
        choices: [
          { label: 'Tell me about this castle fortress', nextNodeId: 'castle' },
          { label: 'How do I reach the Magic Forest?', nextNodeId: 'forest' },
          { label: 'Where is the Dragon’s Cave?', nextNodeId: 'dragon' },
        ],
      },
      castle: {
        id: 'castle',
        text: 'Four stone watchtowers guard this sunlit valley. Cross the drawbridge into the royal courtyard — you can sit on the golden throne or rest at the feast benches!',
        choices: [
          { label: 'Who is waiting inside the courtyard?', nextNodeId: 'keira' },
          { label: 'Show me the way to the Dragon’s Cave', nextNodeId: 'dragon' },
          { label: 'Thank you, Dame Charlize!', nextNodeId: null },
        ],
      },
      keira: {
        id: 'keira',
        text: 'That is Lady Keira Galadriel, Keeper of Castle Chronicles. She knows every ancient archway linking our fortress to the Magic Forest and the Volcanic Cavern.',
        choices: [
          { label: 'How do I travel to the Magic Forest?', nextNodeId: 'forest' },
          { label: 'I will speak with her now!', nextNodeId: null },
        ],
      },
      forest: {
        id: 'forest',
        text: 'To the west across the meadow glows an emerald runic archway. Teleport up to the portal and touch it to step straight into the Magic Forest!',
        choices: [
          { label: 'Transport me to the Magic Forest now!', nextNodeId: null, actionEvent: 'holo-goto-forest' },
          { label: 'Where is the Dragon’s Cave?', nextNodeId: 'dragon' },
          { label: 'I will explore on foot first!', nextNodeId: null },
        ],
      },
      dragon: {
        id: 'dragon',
        text: 'Beyond the northeastern ridge smolders the volcanic archway to Ignis’s Dragon Cave. Anya Yennefer watches over the hoard — tap the dragon to unleash its fiery roar!',
        choices: [
          { label: 'Enter the Dragon’s Cave now!', nextNodeId: null, actionEvent: 'holo-goto-dragon_cave' },
          { label: 'Back to the castle gates', nextNodeId: 'greet' },
          { label: 'Thanks for the guidance!', nextNodeId: null },
        ],
      },
    },
  },

  // HOLODECK CASTLE — Keeper of Chronicles (4-view young model heroine)
  keira: {
    id: 'keira',
    name: 'Lady Keira Galadriel',
    role: 'Keeper of Castle Chronicles',
    accent: '#f59e0b',
    photoUrl: '/src/assets/images/crew_galley_audrey_1798206884741.jpg',
    chromaKey: 'green',
    viewCrops: AUDREY_CROPS,
    holoTint: '#f59e0b',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Welcome to the inner courtyard, Captain! Our chronicles tell how three vast Holodeck realms — the Castle, Magic Forest, and Dragon’s Cave — connect through glowing portals.',
        choices: [
          { label: 'Tell me about Emma Fey in the forest', nextNodeId: 'emma' },
          { label: 'Why does the dragon circle the towers?', nextNodeId: 'dragon' },
          { label: 'How do I return to Aurora-9?', nextNodeId: 'exit' },
        ],
      },
      emma: {
        id: 'emma',
        text: 'Emma Fey tends the glowing Spirit Tree amid giant bioluminescent mushrooms and dozens of fluttering fairies. Step through the western emerald portal to visit her.',
        choices: [
          { label: 'Take me to the Magic Forest!', nextNodeId: null, actionEvent: 'holo-goto-forest' },
          { label: 'Ask another question', nextNodeId: 'greet' },
        ],
      },
      dragon: {
        id: 'dragon',
        text: 'Ignis the Fire Dragon is a proud guardian of the valley. He glides over the keep before returning to his mountain of gold inside the lava cavern.',
        choices: [
          { label: 'Take me to the Dragon’s Cave!', nextNodeId: null, actionEvent: 'holo-goto-dragon_cave' },
          { label: 'Fascinating legend, thank you!', nextNodeId: null },
        ],
      },
      exit: {
        id: 'exit',
        text: 'On the southern meadow ridge stands the golden Holodeck Computer Arch. Use it anytime to reset back to the Hologrid or step straight into the Ship Corridor.',
        choices: [
          { label: 'Reset Holodeck to the Hologrid', nextNodeId: null, actionEvent: 'holo-goto-grid' },
          { label: 'I will keep exploring the Castle!', nextNodeId: null },
        ],
      },
    },
  },

  // HOLODECK MAGIC FOREST — Guardian of the Spirit Glade (4-view young model heroine)
  emma: {
    id: 'emma',
    name: 'Emma Fey',
    role: 'Spirit Forest Guardian',
    accent: '#34d399',
    photoUrl: '/src/assets/images/crew_botanist_zendaya_1798206883442.jpg',
    chromaKey: 'magenta',
    viewCrops: ZENDAYA_CROPS,
    holoTint: '#34d399',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Welcome to the enchanted glade, Captain! Hear the shimmer of fairy wings? Thirty-six winged fairies dance around the Spirit Tree and glowing toadstools.',
        choices: [
          { label: 'What is that towering glowing tree?', nextNodeId: 'tree' },
          { label: 'Where do the forest portals lead?', nextNodeId: 'portals' },
          { label: 'Do you know the Castle guardians?', nextNodeId: 'knights' },
        ],
      },
      tree: {
        id: 'tree',
        text: 'That is the Ancient Spirit Tree — the luminous heart of our woodland. Its canopy nourishes the giant glowing mushrooms, fireflies, and our mirror-bright fairy pool.',
        choices: [
          { label: 'Where do the portals go?', nextNodeId: 'portals' },
          { label: 'A magical sight, thank you!', nextNodeId: null },
        ],
      },
      portals: {
        id: 'portals',
        text: 'To the east stands the stone archway back to Knights’ Castle, while to the northwest a fiery rift opens straight into the Dragon’s Cave!',
        choices: [
          { label: 'Travel to Knights’ Castle', nextNodeId: null, actionEvent: 'holo-goto-castle' },
          { label: 'Venture into the Dragon’s Cave', nextNodeId: null, actionEvent: 'holo-goto-dragon_cave' },
          { label: 'I will enjoy the forest a bit longer!', nextNodeId: null },
        ],
      },
      knights: {
        id: 'knights',
        text: 'Yes! Dame Charlize and Lady Keira often stroll to the forest edge to rest on our mossy benches. Only the bravest visitors dare wake Ignis in his volcanic cavern.',
        choices: [
          { label: 'Bring me to Knights’ Castle', nextNodeId: null, actionEvent: 'holo-goto-castle' },
          { label: 'Thank you, Emma!', nextNodeId: null },
        ],
      },
    },
  },

  // HOLODECK DRAGON'S CAVE — Dragon-Keeper Sorceress (4-view young model heroine)
  anya: {
    id: 'anya',
    name: 'Anya Yennefer',
    role: 'Dragon-Keeper Sorceress',
    accent: '#fb923c',
    photoUrl: '/src/assets/images/crew_astro_margot_1798206884832.jpg',
    chromaKey: 'green',
    viewCrops: MARGOT_CROPS,
    holoTint: '#fb923c',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Watch your step on the basalt bridge over the molten lava, Captain! Before you perches Ignis, sovereign of the golden hoard. Ready to witness his fire breath?',
        choices: [
          { label: 'Awaken Ignis’s fiery roar!', nextNodeId: 'roar', actionEvent: 'holo-dragon-roar' },
          { label: 'Where did all this treasure come from?', nextNodeId: 'hoard' },
          { label: 'How do I reach the Castle or Forest?', nextNodeId: 'portals' },
        ],
      },
      roar: {
        id: 'roar',
        text: 'Look to the golden mound, Captain! Ignis spreads his wings and unleashes a blazing torrent of fire! You can also click directly on the dragon anytime.',
        choices: [
          { label: 'Make Ignis roar again!', nextNodeId: 'roar', actionEvent: 'holo-dragon-roar' },
          { label: 'Show me the cave portals', nextNodeId: 'portals' },
          { label: 'Spectacular, thank you Anya!', nextNodeId: null },
        ],
      },
      hoard: {
        id: 'hoard',
        text: 'Centuries of gilded chalices, crowns, and rubies gathered across the realms. Take a seat on the carved stone Dragon Throne to the right for the best view of the cavern.',
        choices: [
          { label: 'Trigger Ignis’s fire breath!', nextNodeId: 'roar', actionEvent: 'holo-dragon-roar' },
          { label: 'Where do the portals lead?', nextNodeId: 'portals' },
        ],
      },
      portals: {
        id: 'portals',
        text: 'Southwest leads back to Knights’ Castle, southeast opens to the Magic Forest, and the Holodeck Arch behind you returns to the Hologrid or your ship.',
        choices: [
          { label: 'Return to Knights’ Castle', nextNodeId: null, actionEvent: 'holo-goto-castle' },
          { label: 'Step into the Magic Forest', nextNodeId: null, actionEvent: 'holo-goto-forest' },
          { label: 'Reset to Holodeck Grid', nextNodeId: null, actionEvent: 'holo-goto-grid' },
        ],
      },
    },
  },
};
