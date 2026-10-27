/**
 * SparkDuo Candidates & Archetypes Seed Database
 * Rich, multifaceted profiles with traits, curated date activities, icebreakers, and simulated replies.
 */

export const SEED_CANDIDATES = [
  {
    id: 'maya',
    name: 'Maya Lin',
    age: 26,
    profession: 'Architectural Designer & Ceramicist',
    location: 'Wicker Park • 1.8 miles away',
    verified: true,
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
    archetype: 'Creative Minimalist',
    tags: ['Ceramics', 'Brutalist Architecture', 'Specialty Pour-Over', 'Vinyl Records'],
    bio: 'Drafting daylight spaces by trade, hand-throwing stoneware cups by weekend. Looking for unhurried dinners and intentional conversation.',
    traits: {
      weekend: 'slow_morning',
      conflict: 'direct_discussion',
      anchor: 'creative_autonomy',
      energyVibe: 'calm_reflective',
      intentTier4: 'serious_connection',
    },
    dateActivities: [
      {
        id: 'date_maya_1',
        title: 'Artisanal Pour-Over & Independent Bookstore Stroll',
        tag: 'Low-Pressure • High Conversation',
        icon: '☕',
        description: 'Explore quiet architectural monographs at City Lit Books followed by single-origin Ethiopian pour-overs.',
        matchNote: 'Matches your shared morning energy and creative anchor.'
      },
      {
        id: 'date_maya_2',
        title: 'Ceramic Wheel Workshop & Casual Matcha',
        tag: 'Interactive • Creative Flow',
        icon: '🏺',
        description: 'A 45-minute casual wheel throwing session at Penguin Foot Clay Studio with warm ceremonial matcha.',
        matchNote: 'Taps into tactile creativity with zero awkward staring.'
      },
      {
        id: 'date_maya_3',
        title: 'Intimate Japanese Vinyl Listening Bar & Small Plates',
        tag: 'Atmospheric • Evening Vibe',
        icon: '🎷',
        description: 'Sip yuzu spritzers while listening to classic Blue Note jazz on analog McIntosh tube amplifiers.',
        matchNote: 'Syncs with your Friday night acoustic preferences.'
      }
    ],
    icebreakers: [
      "I noticed you draft daylight architecture—what's your absolute favorite space in the city?",
      "Saw your ceramic cups! Do you throw stoneware or porcelain mostly?",
      "We both prefer direct, same-day communication over cooling off. Such a rare trait on here!"
    ],
    simulatedReplies: [
      "That's so true! Really glad the algorithm paired us up. I love direct conversation—saves so much guesswork.",
      "Stoneware all the way! There's something so grounding about the raw clay texture.",
      "Would honestly love to check out that coffee & bookstore spot you ranked!"
    ]
  },
  {
    id: 'julian',
    name: 'Julian Vance',
    age: 28,
    profession: 'Cognitive Neuroscientist & Cellist',
    location: 'Lincoln Park • 2.4 miles away',
    verified: true,
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
    archetype: 'Curious Analytical',
    tags: ['Computational Neuroscience', 'Bach Suites', 'Rock Climbing', 'Espresso Machines'],
    bio: 'Deciphering synaptic plasticity in the lab by day, playing chamber quartets by night. Fascinated by people who question conventional wisdom.',
    traits: {
      weekend: 'active_nature',
      conflict: 'space_then_talk',
      anchor: 'curious_analytical',
      energyVibe: 'intellectual_playful',
      intentTier4: 'serious_connection',
    },
    dateActivities: [
      {
        id: 'date_julian_1',
        title: 'Bouldering Session & Rooftop Post-Climb Cider',
        tag: 'Active • Playful Energy',
        icon: '🧗',
        description: 'Casual problem-solving routes at Brooklyn Boulders followed by crisp hard cider overlooking the river.',
        matchNote: 'Combines dynamic problem solving with relaxed banter.'
      },
      {
        id: 'date_julian_2',
        title: 'Chamber Music Rehearsal & Intimate Bistro Wine',
        tag: 'Cultural • Sensory Immersion',
        icon: '🎻',
        description: 'Sit in on a quiet open cello rehearsal followed by natural natural pinot noir at a corner French bistro.',
        matchNote: 'Direct immersion in his acoustic and artistic passion.'
      },
      {
        id: 'date_julian_3',
        title: 'Observatory Stargazing & Late-Night Ramen',
        tag: 'Deep Curiosity • Night Rhythm',
        icon: '🔭',
        description: 'Telescope viewing at Adler Planetarium followed by steaming tonkotsu ramen in West Loop.',
        matchNote: 'Pairs intellectual curiosity with cozy warmth.'
      }
    ],
    icebreakers: [
      "Playing cello while doing cognitive neurobiology is such a cool synthesis of arts and logic!",
      "What bouldering grade are you working on right now?",
      "I see your conflict style is taking calm space before talking—I really respect that emotional pacing."
    ],
    simulatedReplies: [
      "Haha thank you! There's actually a huge overlap between polyphonic music and neuronal firing rhythms.",
      "Currently stuck on a tricky V5 crimp problem, but determined to crack it this week!",
      "I find taking an hour to breathe avoids so much unnecessary reaction. Great to see we're aligned there."
    ]
  },
  {
    id: 'elena',
    name: 'Elena Rostova',
    age: 27,
    profession: 'Botanical Landscape Architect',
    location: 'Hyde Park • 3.1 miles away',
    verified: true,
    photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
    archetype: 'Earthy Grounded',
    tags: ['Native Flora', 'Greenhouse Design', 'Trail Running', 'Sourdough'],
    bio: 'Designing urban conservation gardens. Happiest with soil on my hands, botanical sketches, or halfway up an alpine ridge.',
    traits: {
      weekend: 'active_nature',
      conflict: 'direct_discussion',
      anchor: 'creative_autonomy',
      energyVibe: 'grounded_warm',
      intentTier4: 'serious_connection',
    },
    dateActivities: [
      {
        id: 'date_elena_1',
        title: 'Garfield Park Conservatory Walk & Herbal Tea',
        tag: 'Sensory Flora • Unhurried Warmth',
        icon: '🌿',
        description: 'Breathe humid tropical warmth in the Fern Room followed by loose-leaf oolong tea.',
        matchNote: 'Surrounded by lush greens with natural walking pacing.'
      },
      {
        id: 'date_elena_2',
        title: 'Farmers Market Tastings & Fresh Pasta Making',
        tag: 'Culinary Craft • Collaborative',
        icon: '🍝',
        description: 'Pick fresh heirloom tomatoes and sage at Green City Market, then roll fresh tagliatelle together.',
        matchNote: 'Hands-on connection centered on honest ingredients.'
      },
      {
        id: 'date_elena_3',
        title: 'Sunrise Kayaking on the River & Bakery Croissants',
        tag: 'Early Riser • Golden Hour',
        icon: '🛶',
        description: 'Paddle calm morning waters under waking bridges, landing near a French bakery for warm croissants.',
        matchNote: 'Taps directly into early morning energy rhythm.'
      }
    ],
    icebreakers: [
      "The Garfield Park Conservatory is pure magic—which room is your absolute favorite?",
      "Do you bake sourdough regularly or keep a wild starter alive?",
      "Direct communication plus a love for slow natural spaces feels like the best combination."
    ],
    simulatedReplies: [
      "The Desert House when the sun hits the agaves at 4pm! Absolutely breathtaking.",
      "My starter 'Lev' is turning 4 years old this spring! Happy to share some discard anytime.",
      "Couldn't agree more. Clear communication allows real peace to happen."
    ]
  },
  {
    id: 'marcus',
    name: 'Marcus Thorne',
    age: 29,
    profession: 'Independent Book Publisher & Essayist',
    location: 'Logan Square • 1.2 miles away',
    verified: true,
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
    archetype: 'Literary Contemplative',
    tags: ['Letterpress', 'Philosophy of Science', 'Espresso Roasting', 'Cinema'],
    bio: 'Hand-binding limited edition poetry volumes. Believer in long walks, slow journalism, and deeply considered questions.',
    traits: {
      weekend: 'slow_morning',
      conflict: 'space_then_talk',
      anchor: 'creative_autonomy',
      energyVibe: 'literary_calm',
      intentTier4: 'serious_connection',
    },
    dateActivities: [
      {
        id: 'date_marcus_1',
        title: 'Vintage Letterpress Studio Tour & Custom Print',
        tag: 'Tactile Print • Historic Craft',
        icon: '📜',
        description: 'Set wood-type movable letters on a 1920s Heidelberg press and print a mutual keepsake quote.',
        matchNote: 'Tactile craft experience evoking artisanal intimacy.'
      },
      {
        id: 'date_marcus_2',
        title: 'Independent Cinema Double Feature & Negronis',
        tag: 'Cinematic • Deep Conversation',
        icon: '🎞️',
        description: 'Watch a 35mm restored French classic at Music Box Theatre followed by bitter aperitivos across the street.',
        matchNote: 'Rich fodder for conversational exchange.'
      },
      {
        id: 'date_marcus_3',
        title: 'Antique Record Hunting & French Press Coffee',
        tag: 'Relaxed Discovery • Acoustic',
        icon: '📻',
        description: 'Browse dusty crates at Dusty Groove followed by slow French press brewing.',
        matchNote: 'Natural unhurried weekend pace.'
      }
    ],
    icebreakers: [
      "What is the most beautiful book you've ever printed or bound by hand?",
      "Letterpress has such incredible tactile soul—how did you get into typography?",
      "I also love taking intentional time on weekends rather than rushing around."
    ],
    simulatedReplies: [
      "Bound a bilingual edition of Rilke's Sonnets in raw unbleached Japanese Kozo paper last winter—still my favorite.",
      "Started as an apprentice at a print cooperative in college and fell in love with ink and heavy iron.",
      "The modern world is so rushed. Unhurried conversation is genuine luxury."
    ]
  },
  {
    id: 'chloe',
    name: 'Chloe Zhang',
    age: 27,
    profession: 'Industrial Product Designer & Cyclist',
    location: 'West Loop • 2.0 miles away',
    verified: true,
    photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
    archetype: 'Modern Pragmatist',
    tags: ['Ergonomics', 'Gravel Biking', 'Specialty Coffee', 'Minimalist Living'],
    bio: 'Designing sustainable everyday objects that reduce human clutter. Spending free hours on 40-mile gravel rides and seeking the best cortado in Chicago.',
    traits: {
      weekend: 'active_nature',
      conflict: 'direct_discussion',
      anchor: 'curious_analytical',
      energyVibe: 'energetic_curious',
      intentTier4: 'serious_connection',
    },
    dateActivities: [
      {
        id: 'date_chloe_1',
        title: 'Lakeshore Gravel Bike Cruise & Bakery Pitstop',
        tag: 'Active Outdoor • Breeze & Sunshine',
        icon: '🚲',
        description: 'Ride along the quiet south lakefront path with fresh cardamom buns at a lakeside pop-up.',
        matchNote: 'Combines shared active rhythm with relaxed treats.'
      },
      {
        id: 'date_chloe_2',
        title: 'Cortado Taste-Flight & Design Museum Walk',
        tag: 'Caffeine & Form • Conversational',
        icon: '☕',
        description: 'Compare 3 micro-lot espressos at Metric Coffee followed by contemporary design exhibits.',
        matchNote: 'Perfect blend of aesthetic discussion and great coffee.'
      },
      {
        id: 'date_chloe_3',
        title: 'Woodworking Spoon Carving & Cider Flight',
        tag: 'Hands-On • Creative Craft',
        icon: '🪵',
        description: 'Carve your own cherry-wood coffee scoop with Japanese gouges while sampling heritage ciders.',
        matchNote: 'Creative flow with tangible results.'
      }
    ],
    icebreakers: [
      "What's the best gravel bike route within an hour of the city?",
      "Designing objects to reduce clutter is such a refreshing design philosophy!",
      "I love that you're direct about what you want. Makes dating so much healthier."
    ],
    simulatedReplies: [
      "The Des Plaines River Trail on an early crisp morning! Nothing compares to it.",
      "Good design should whisper, not scream! It should make daily rituals calmer.",
      "Life is too short for guessing games! Mutual honesty is everything."
    ]
  }
];
