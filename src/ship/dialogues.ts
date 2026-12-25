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
  bodyArtStyle?: 'uv-tribal' | 'botanical-neon';
  isShipCrew?: boolean;
  quickLines?: string[];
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
const CHARLIZE_FANTASY_CROPS: ViewCrops4 = [
  [0.02, 0.25],
  [0.29, 0.46],
  [0.51, 0.75],
  [0.79, 0.96],
];
const KEIRA_FANTASY_CROPS: ViewCrops4 = [
  [0.02, 0.24],
  [0.27, 0.45],
  [0.50, 0.73],
  [0.78, 0.96],
];
const EMMA_FANTASY_CROPS: ViewCrops4 = [
  [0.02, 0.25],
  [0.27, 0.46],
  [0.50, 0.75],
  [0.78, 0.98],
];
const ANYA_FANTASY_CROPS: ViewCrops4 = [
  [0.04, 0.26],
  [0.30, 0.47],
  [0.52, 0.74],
  [0.78, 0.95],
];
const SYDNEY_BEACH_CROPS: ViewCrops4 = [
  [0.03, 0.22],
  [0.29, 0.44],
  [0.52, 0.72],
  [0.80, 0.96],
];
const CHLOE_BEACH_CROPS: ViewCrops4 = [
  [0.03, 0.23],
  [0.31, 0.47],
  [0.54, 0.74],
  [0.80, 0.96],
];
const FLORENCE_BEACH_CROPS: ViewCrops4 = [
  [0.02, 0.22],
  [0.29, 0.44],
  [0.52, 0.72],
  [0.80, 0.96],
];
const ANA_BEACH_CROPS: ViewCrops4 = [
  [0.02, 0.22],
  [0.30, 0.45],
  [0.51, 0.71],
  [0.80, 0.96],
];
const ZOE_BEACH_CROPS: ViewCrops4 = [
  [0.02, 0.21],
  [0.30, 0.45],
  [0.48, 0.68],
  [0.84, 0.99],
];
const DUA_BODYART_CROPS: ViewCrops4 = [
  [0.03, 0.24],
  [0.29, 0.44],
  [0.52, 0.73],
  [0.81, 0.96],
];
const HAILEY_SANCTUARY_CROPS: ViewCrops4 = [
  [0.04, 0.22],
  [0.30, 0.44],
  [0.54, 0.72],
  [0.82, 0.96],
];
const BELLA_SANCTUARY_CROPS: ViewCrops4 = [
  [0.03, 0.22],
  [0.29, 0.44],
  [0.54, 0.73],
  [0.82, 0.96],
];
const KENDALL_SANCTUARY_CROPS: ViewCrops4 = [
  [0.04, 0.22],
  [0.31, 0.45],
  [0.54, 0.72],
  [0.80, 0.94],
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
    isShipCrew: true,
    quickLines: [
      'Standing by, Captain! Use the Command button on me for orders or full briefing.',
      'All decks report nominal, Captain. Ready to follow your lead whenever you say!',
      'Aurora-9 is holding steady orbit. Open my command menu if you need a full report.',
    ],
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
    isShipCrew: true,
    quickLines: [
      'Hi Captain! The Bio-Dome lagoon is lovely today — you can even wade right into the water!',
      'Fresh mint and berries are thriving! Press the Command button on me to chat or ask me to follow.',
    ],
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
    isShipCrew: true,
    quickLines: [
      'Hello Captain! Aurora-IV’s rings are crystal clear today.',
      'Just logging a new spectrograph sweep — press the Command button on me for a full dialogue!',
    ],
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
    isShipCrew: true,
    quickLines: [
      'Hey Captain! Fresh Aurora Espresso and Mint Tea are always ready.',
      'Need a drink or want me to tag along on a deck walk? Use your Command button on me!',
    ],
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
    isShipCrew: true,
    quickLines: [
      'Good to see you, Captain! Every crew biometric reading is spotless.',
      'Doing my rounds between Cryobay and Lounge — open my Command menu if you want to talk!',
    ],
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
    isShipCrew: true,
    quickLines: [
      'Captain! The fusion core is purring like a dream.',
      'Just running a quick conduit inspection — press the Command button on me for orders or dialogue.',
    ],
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

  // HOLODECK CASTLE — Royal Castle Guardian (4-view short-haired fantasy heroine)
  charlize: {
    id: 'charlize',
    name: 'Dame Charlize Targaryen',
    role: 'Royal Castle Guardian',
    accent: '#ef4444',
    photoUrl: '/src/assets/images/holo_fantasy_charlize_1798209173562.jpg',
    chromaKey: 'green',
    viewCrops: CHARLIZE_FANTASY_CROPS,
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

  // HOLODECK CASTLE — Keeper of Chronicles (4-view short-haired fantasy heroine)
  keira: {
    id: 'keira',
    name: 'Lady Keira Galadriel',
    role: 'Keeper of Castle Chronicles',
    accent: '#f59e0b',
    photoUrl: '/src/assets/images/holo_fantasy_keira_1798209174466.jpg',
    chromaKey: 'green',
    viewCrops: KEIRA_FANTASY_CROPS,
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

  // HOLODECK MAGIC FOREST — Guardian of the Spirit Glade (4-view short-haired fantasy fairy)
  emma: {
    id: 'emma',
    name: 'Emma Fey',
    role: 'Spirit Forest Guardian',
    accent: '#34d399',
    photoUrl: '/src/assets/images/holo_fantasy_emma_1798209177093.jpg',
    chromaKey: 'magenta',
    viewCrops: EMMA_FANTASY_CROPS,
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

  // HOLODECK DRAGON'S CAVE — Dragon-Keeper Sorceress (4-view short-haired fantasy sorceress)
  anya: {
    id: 'anya',
    name: 'Anya Yennefer',
    role: 'Dragon-Keeper Sorceress',
    accent: '#fb923c',
    photoUrl: '/src/assets/images/holo_fantasy_anya_1798209176498.jpg',
    chromaKey: 'green',
    viewCrops: ANYA_FANTASY_CROPS,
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

  // HOLODECK TROPICAL BEACH — 5 Short-Haired Beach Swimmers in Swimwear
  sydney: {
    id: 'sydney',
    name: 'Sydney Amidala',
    role: 'Cove Lifeguard',
    accent: '#06b6d4',
    photoUrl: '/src/assets/images/holo_beach_sydney_1798209888810.jpg',
    chromaKey: 'magenta',
    viewCrops: SYDNEY_BEACH_CROPS,
    quickLines: [
      'Welcome to Sunny Cove, Captain! The turquoise water is warm — teleport right in for a swim!',
      'Not a single ship engine hum out here — just ocean surf and sunshine!',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Welcome to Sunny Cove Beach, Captain! The bay is 27 °C and crystal clear — plus two coastal portals now link us directly to Solstice Cove Sanctuary and Painted Sands Body-Art Beach!',
        choices: [
          { label: 'Visit Solstice Cove (Sun Sanctuary)', nextNodeId: null, actionEvent: 'holo-goto-beach_sanctuary' },
          { label: 'Visit Painted Sands (Body-Art Cove)', nextNodeId: null, actionEvent: 'holo-goto-beach_bodyart' },
          { label: 'Can I teleport straight into the ocean?', nextNodeId: 'swim' },
        ],
      },
      swim: {
        id: 'swim',
        text: 'Yes! Aim your teleport arc straight onto the turquoise water — you can wade in the shallows or swim out past the pier alongside all the girls!',
        choices: [
          { label: 'Where are the sunbeds?', nextNodeId: 'pier' },
          { label: 'I am jumping in right now!', nextNodeId: null },
        ],
      },
      pier: {
        id: 'pier',
        text: 'Check out the wooden pier on the west side of the cove, or kick back on any sunbed under the striped beach umbrellas — they all have seated teleport pads!',
        choices: [
          { label: 'Back to the cove greeting', nextNodeId: 'greet' },
          { label: 'Sounds like paradise, Sydney!', nextNodeId: null },
        ],
      },
    },
  },

  chloe: {
    id: 'chloe',
    name: 'Chloe Portman',
    role: 'Lagoon Free-Diver',
    accent: '#f43f5e',
    photoUrl: '/src/assets/images/holo_beach_chloe_1798209889387.jpg',
    chromaKey: 'green',
    viewCrops: CHLOE_BEACH_CROPS,
    quickLines: [
      'Come on in, Captain! The water out here feels amazing!',
      'Love this short bob for swimming — dries in five minutes under the tropical sun!',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Hey Captain! The waves out here in the shallows are incredible. Nothing beats a quick swim between starship shifts!',
        choices: [
          { label: 'How deep does the bay get?', nextNodeId: 'depth' },
          { label: 'Who else is swimming out here?', nextNodeId: 'friends' },
          { label: 'Enjoy the waves, Chloe!', nextNodeId: null },
        ],
      },
      depth: {
        id: 'depth',
        text: 'It slopes smoothly from ankle-deep golden sand out to a buoyancy-supported swim zone — so you can float right beside us without going under!',
        choices: [
          { label: 'Who else is in the cove?', nextNodeId: 'friends' },
          { label: 'Awesome, see you in the surf!', nextNodeId: null },
        ],
      },
      friends: {
        id: 'friends',
        text: 'Ana and Zoe are swimming right out past the sandbar, Florence is by the beach umbrellas, and Sydney watches over the shoreline. Use your Command button if you want me to swim with you!',
        choices: [
          { label: 'Back to start', nextNodeId: 'greet' },
          { label: 'Catch you on the next wave!', nextNodeId: null },
        ],
      },
    },
  },

  florence: {
    id: 'florence',
    name: 'Florence Stark',
    role: 'Sun Deck Host',
    accent: '#eab308',
    photoUrl: '/src/assets/images/holo_beach_florence_1798209890902.jpg',
    chromaKey: 'green',
    viewCrops: FLORENCE_BEACH_CROPS,
    quickLines: [
      'Grab a sunbed under the umbrellas, Captain — best view of the whole cove!',
      'Press your Command button anytime to summon the Holodeck Arch right to the sand!',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Sunny afternoon, Captain! The golden sand is warm, the palms are swaying, and the whole bay is buzzing with swimmers. Relaxing on the shore or heading into the water?',
        choices: [
          { label: 'How do I summon the Holodeck Arch?', nextNodeId: 'arch' },
          { label: 'Tell me about this tropical cove', nextNodeId: 'cove' },
          { label: 'Just soaking in the sun, thanks!', nextNodeId: null },
        ],
      },
      arch: {
        id: 'arch',
        text: 'Press your Context Command button while looking at the beach or sky and choose "Summon Arch" — the Holodeck Computer Arch materializes right in front of you!',
        choices: [
          { label: 'End program and return to Hologrid', nextNodeId: null, actionEvent: 'holo-goto-grid' },
          { label: 'Good to know, Florence!', nextNodeId: null },
        ],
      },
      cove: {
        id: 'cove',
        text: 'Full acoustic isolation keeps Aurora-9’s engine hum completely outside — all you hear here are rhythmic tropical ocean waves and warm sea breeze.',
        choices: [
          { label: 'Back to start', nextNodeId: 'greet' },
          { label: 'Absolute perfection!', nextNodeId: null },
        ],
      },
    },
  },

  ana: {
    id: 'ana',
    name: 'Ana Leia',
    role: 'Bay Swimmer',
    accent: '#38bdf8',
    photoUrl: '/src/assets/images/holo_beach_ana_1798209891182.jpg',
    chromaKey: 'green',
    viewCrops: ANA_BEACH_CROPS,
    quickLines: [
      'The turquoise water out here is so refreshing, Captain!',
      'Teleport straight out to the floating rings — we are all swimming around the bay!',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Hey Captain! Glad you swam out to say hi! Look how clear the turquoise water is from out here in the middle of the bay.',
        choices: [
          { label: 'Is the pier worth checking out?', nextNodeId: 'pier' },
          { label: 'Want to swim along with me?', nextNodeId: 'follow' },
          { label: 'See you around the bay, Ana!', nextNodeId: null },
        ],
      },
      pier: {
        id: 'pier',
        text: 'Definitely! You can teleport right onto the weathered timber pier to the west — it gives an amazing panoramic view over all the swimmers and palm trees.',
        choices: [
          { label: 'Can you follow me?', nextNodeId: 'follow' },
          { label: 'Heading to the pier next!', nextNodeId: null },
        ],
      },
      follow: {
        id: 'follow',
        text: 'I would love to! Just point at me and press your Context Command button, then pick "Follow Me" — I will wade and swim right beside you across the cove!',
        choices: [
          { label: 'Back to start', nextNodeId: 'greet' },
          { label: 'Will do, Ana!', nextNodeId: null },
        ],
      },
    },
  },

  zoe: {
    id: 'zoe',
    name: 'Zoe Trinity',
    role: 'Reef Swimmer',
    accent: '#a855f7',
    photoUrl: '/src/assets/images/holo_beach_zoe_1798209890698.jpg',
    chromaKey: 'green',
    viewCrops: ZOE_BEACH_CROPS,
    quickLines: [
      'Watch out for the floating beach balls, Captain — the surf is playful today!',
      'Best Holodeck simulation aboard Aurora-9, hands down!',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Hi Captain! Swimming out near the eastern headland is my favorite spot — bright turquoise ripples, warm breeze, and a full view of the palm shoreline!',
        choices: [
          { label: 'How does this compare to Fantasy Realm?', nextNodeId: 'compare' },
          { label: 'Switch to Fantasy Realm', nextNodeId: null, actionEvent: 'holo-goto-castle' },
          { label: 'Enjoy the swim, Zoe!', nextNodeId: null },
        ],
      },
      compare: {
        id: 'compare',
        text: 'Dragons and castles are thrilling, sure — but floating in warm tropical ocean waves with zero engine noise beats dodging dragon fire any afternoon!',
        choices: [
          { label: 'Launch Fantasy Realm anyway', nextNodeId: null, actionEvent: 'holo-goto-castle' },
          { label: 'You have a point, Zoe!', nextNodeId: null },
        ],
      },
    },
  },

  // HOLODECK — SOLSTICE COVE (Secluded Free-Spirit Clothing-Optional Sun Sanctuary)
  hailey: {
    id: 'hailey',
    name: 'Hailey Monroe',
    role: 'Solstice Cove Host',
    accent: '#f59e0b',
    photoUrl: '/src/assets/images/holo_sanctuary_hailey_1798215290194.jpg',
    chromaKey: 'green',
    viewCrops: HAILEY_SANCTUARY_CROPS,
    quickLines: [
      'Welcome to Solstice Cove, Captain — kick off your boots and soak in the golden sunset!',
      'This sheltered sanctuary bay is pure peace — clothing-optional, carefree, and warm all evening.',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Welcome to Solstice Cove, Captain! This secluded golden-hour bay is our free-spirited clothing-optional sun sanctuary — framed by bamboo privacy screens, linen cabanas, and calm sunset surf.',
        choices: [
          { label: 'What makes Solstice Cove special?', nextNodeId: 'vibe' },
          { label: 'Travel to Painted Sands (Body-Art Cove)', nextNodeId: null, actionEvent: 'holo-goto-beach_bodyart' },
          { label: 'Return to Sunny Cove Beach', nextNodeId: null, actionEvent: 'holo-goto-beach' },
        ],
      },
      vibe: {
        id: 'vibe',
        text: 'Zero crowds, zero dress codes, just warm sunset breeze, driftwood sun decks, and gentle coral-turquoise water. Everyone here is super relaxed — feel free to lounge on any cabana bed or wade out with Bella and Kendall!',
        choices: [
          { label: 'Where is the Holodeck Arch?', nextNodeId: 'arch' },
          { label: 'Pure bliss, Hailey!', nextNodeId: null },
        ],
      },
      arch: {
        id: 'arch',
        text: 'Just like on a classic starship, the Holodeck Arch automatically fades away after a short time so nothing spoils the sunset! Press your Context Command button anytime to summon or dismiss it.',
        choices: [
          { label: 'Back to start', nextNodeId: 'greet' },
          { label: 'Enjoy the sunset, Hailey!', nextNodeId: null },
        ],
      },
    },
  },

  bella: {
    id: 'bella',
    name: 'Bella Sol',
    role: 'Sunset Deck Lounger',
    accent: '#fb923c',
    photoUrl: '/src/assets/images/holo_sanctuary_bella_1798215292106.jpg',
    chromaKey: 'green',
    viewCrops: BELLA_SANCTUARY_CROPS,
    quickLines: [
      'The driftwood deck over the sunset lagoon has the best view on Aurora-9, Captain!',
      'So refreshing to leave uniforms behind and just breathe the warm ocean air.',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Golden hour hits differently out here on Solstice Cove, doesn’t it, Captain? Between the sheer bamboo cabanas and the warm sunset lagoon, you completely forget we are light-years from Earth.',
        choices: [
          { label: 'Have you seen the Body-Art Cove?', nextNodeId: 'bodyart' },
          { label: 'Want to stroll along the cove with me?', nextNodeId: 'follow' },
          { label: 'Relax and enjoy the glow, Bella!', nextNodeId: null },
        ],
      },
      bodyart: {
        id: 'bodyart',
        text: 'Painted Sands Cove is just through the western coastal archway — Dua, Cara, and Lily host a dazzling UV tropical body-paint festival right on the bioluminescent beach!',
        choices: [
          { label: 'Take me to Painted Sands Cove', nextNodeId: null, actionEvent: 'holo-goto-beach_bodyart' },
          { label: 'I will stay in Solstice Cove a bit longer', nextNodeId: null },
        ],
      },
      follow: {
        id: 'follow',
        text: 'Anytime, Captain! Point at me, press your Context Command button, and choose "Follow Me" — I will walk the driftwood deck or wade into the sunset surf right beside you.',
        choices: [
          { label: 'Back to start', nextNodeId: 'greet' },
          { label: 'See you on the sand, Bella!', nextNodeId: null },
        ],
      },
    },
  },

  kendall: {
    id: 'kendall',
    name: 'Kendall Star',
    role: 'Lagoon Sunbather',
    accent: '#f472b6',
    photoUrl: '/src/assets/images/holo_sanctuary_kendall_1798215288879.jpg',
    chromaKey: 'green',
    viewCrops: KENDALL_SANCTUARY_CROPS,
    quickLines: [
      'The sunset water is silk-warm out here — teleport straight into the lagoon, Captain!',
      'Love how quiet and free-spirited Solstice Cove feels after a long bridge watch.',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Hey Captain! Come wade out into the calm sanctuary surf — the amber sunset reflection across the turquoise water is mesmerizing from out here.',
        choices: [
          { label: 'Hop over to Sunny Cove Beach', nextNodeId: null, actionEvent: 'holo-goto-beach' },
          { label: 'Hop over to Painted Sands Body-Art Cove', nextNodeId: null, actionEvent: 'holo-goto-beach_bodyart' },
          { label: 'Catch you in the waves, Kendall!', nextNodeId: null },
        ],
      },
    },
  },

  // HOLODECK — PAINTED SANDS COVE (Tropical UV Body-Art Festival Beach)
  dua: {
    id: 'dua',
    name: 'Dua Vega',
    role: 'Master Body-Art Artist',
    accent: '#ec4899',
    photoUrl: '/src/assets/images/holo_bodyart_dua_1798215291790.jpg',
    chromaKey: 'green',
    viewCrops: DUA_BODYART_CROPS,
    quickLines: [
      'Welcome to Painted Sands Cove, Captain — tonight everyone on the beach wears pure tropical body art!',
      'Neon hibiscus, liquid gold waves, and waterproof UV pigments that glow right in the ocean!',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Welcome to Painted Sands Cove, Captain! Out here there are no swimsuits — only dazzling waterproof tropical body art painted head to toe in neon hibiscus, ocean waves, and shimmering gold!',
        choices: [
          { label: 'Tell me about the UV body-paint festival', nextNodeId: 'festival' },
          { label: 'Visit Solstice Cove (Sun Sanctuary)', nextNodeId: null, actionEvent: 'holo-goto-beach_sanctuary' },
          { label: 'Return to Sunny Cove Beach', nextNodeId: null, actionEvent: 'holo-goto-beach' },
        ],
      },
      festival: {
        id: 'festival',
        text: 'We set up bamboo paint-bar tiki studios right along the twilight shore! Cara specializes in ultraviolet tribal filigree, Lily paints glowing botanical butterflies, and my specialty is turquoise-and-magenta hibiscus surf murals.',
        choices: [
          { label: 'Does the paint glow in the ocean?', nextNodeId: 'glow' },
          { label: 'Incredible artistry, Dua!', nextNodeId: null },
        ],
      },
      glow: {
        id: 'glow',
        text: 'Yes! Dive into the bioluminescent lagoon and watch the pigments shimmer alongside the glowing waves — you can teleport straight into the water or onto the illuminated festival boardwalk!',
        choices: [
          { label: 'Back to start', nextNodeId: 'greet' },
          { label: 'Time to explore the festival!', nextNodeId: null },
        ],
      },
    },
  },

  cara: {
    id: 'cara',
    name: 'Cara Skye',
    role: 'UV Tribal Body-Art Model',
    accent: '#a855f7',
    photoUrl: '/src/assets/images/holo_sanctuary_hailey_1798215290194.jpg',
    chromaKey: 'green',
    viewCrops: HAILEY_SANCTUARY_CROPS,
    bodyArtStyle: 'uv-tribal',
    quickLines: [
      'Check out these ultraviolet tribal swirls under the twilight lanterns, Captain!',
      'Painted Sands Cove is the wildest tropical art beach in the entire Holodeck!',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Hey Captain! Just stepped out of the UV paint tiki booth — neon violet, electric magenta, and gold tribal waves from shoulders to ankles. What do you think?',
        choices: [
          { label: 'Looks electric! How do I visit the other coves?', nextNodeId: 'coves' },
          { label: 'Want to tour the festival beach with me?', nextNodeId: 'follow' },
          { label: 'Absolute masterpiece, Cara!', nextNodeId: null },
        ],
      },
      coves: {
        id: 'coves',
        text: 'Take the western glowing archway for Sunny Cove’s bright midday bay, or the eastern archway for Solstice Cove’s secluded sunset sanctuary — or use your Context Command button anytime!',
        choices: [
          { label: 'Go to Solstice Cove', nextNodeId: null, actionEvent: 'holo-goto-beach_sanctuary' },
          { label: 'Go to Sunny Cove', nextNodeId: null, actionEvent: 'holo-goto-beach' },
        ],
      },
      follow: {
        id: 'follow',
        text: 'Count me in! Point at me, hit your Context Command button, and select "Follow Me" — I will stroll the glowing sands and swim the bioluminescent lagoon with you!',
        choices: [
          { label: 'Back to start', nextNodeId: 'greet' },
          { label: 'Let’s enjoy the festival!', nextNodeId: null },
        ],
      },
    },
  },

  lily: {
    id: 'lily',
    name: 'Lily Breeze',
    role: 'Botanical Neon Body-Artist',
    accent: '#22d3ee',
    photoUrl: '/src/assets/images/holo_sanctuary_kendall_1798215288879.jpg',
    chromaKey: 'green',
    viewCrops: KENDALL_SANCTUARY_CROPS,
    bodyArtStyle: 'botanical-neon',
    quickLines: [
      'Emerald vines, coral blossoms, and glowing turquoise waves — all hand-painted in UV body art!',
      'Try the glowing beach cushions or wade into the bioluminescent surf, Captain!',
    ],
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: 'Hi Captain! Isn’t this bioluminescent dusk magic? Out here on Painted Sands Cove, every guest is a living canvas of glowing tropical flora and neon ocean currents!',
        choices: [
          { label: 'Visit Sunny Cove Beach', nextNodeId: null, actionEvent: 'holo-goto-beach' },
          { label: 'Visit Solstice Cove Sanctuary', nextNodeId: null, actionEvent: 'holo-goto-beach_sanctuary' },
          { label: 'Love the botanical body-art, Lily!', nextNodeId: null },
        ],
      },
    },
  },
};
