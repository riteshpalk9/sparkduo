/**
 * SparkDuo Candidates & Archetypes Database
 * Includes personality anchors, conflict styles, weekend rhythms, and date activities
 */

const CANDIDATES = [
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
      weekend: 'slow_morning', // Early coffee & creative projects
      conflict: 'direct_discussion', // Vulnerable, direct discussion
      anchor: 'creative_autonomy', // Creative freedom & intellectual curiosity
      energyVibe: 'calm_reflective',
      intentTier4: 'serious_connection',
    },
    // Tailored In-Person Date Activities for the Mutual Ranking Engine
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
    id: 'liam',
    name: 'Liam Vance',
    age: 28,
    profession: 'Indie Game Narrative Designer',
    location: 'Logan Square • 3.2 miles away',
    verified: true,
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
    archetype: 'Intellectual Storyteller',
    tags: ['Sci-Fi Novellas', 'Synthesizers', 'Bouldering', 'Trail Running'],
    bio: 'Writing branching dialogue trees by day, running forest trails on Saturday mornings. Looking for deep curiosity and playful debate.',
    traits: {
      weekend: 'active_nature', // Forest runs & bouldering
      conflict: 'space_then_talk', // Takes 24 hours of space to process
      anchor: 'creative_autonomy', // Creative autonomy
      energyVibe: 'curious_analytical',
      intentTier4: 'serious_connection',
    },
    dateActivities: [
      {
        id: 'date_liam_1',
        title: 'Low-Key Bouldering Session & Acai Bowls',
        tag: 'Playful • Active Movement',
        icon: '🧗',
        description: 'Casual climbing at First Ascent, working on easy problem routes followed by fresh acai bowls.',
        matchNote: 'Lighthearted physical fun that takes the pressure off eye contact.'
      },
      {
        id: 'date_liam_2',
        title: 'Indie Board Game Nook & Craft Ciders',
        tag: 'Cozy • Brainy Banter',
        icon: '🎲',
        description: 'Play a quick two-player cooperative game like Wingspan or Codenames over local dry orchard ciders.',
        matchNote: 'Matches your shared appreciation for thoughtful game design.'
      },
      {
        id: 'date_liam_3',
        title: 'Sp spontaneous Vintage Sci-Fi Book Hunting & Tacos',
        tag: 'Casual Explorer • Street Food',
        icon: '🌮',
        description: 'Browse dusty 70s paperback covers at Myopic Books, then grab carnitas tacos around the corner.',
        matchNote: 'Combines spontaneous street exploration with narrative curiosity.'
      }
    ],
    icebreakers: [
      "Narrative game design sounds fascinating! Are you working on interactive fiction or RPG lore?",
      "Bouldering + sci-fi novellas is the ultimate mind-body combo. Where do you climb?",
      "The Duo algorithm flagged our matching creative autonomy score. What project are you obsessed with right now?"
    ],
    simulatedReplies: [
      "Haha good eye! Currently crafting an indie detective game set in a drowned neo-Venice.",
      "First Ascent in Logan Square! It's the best mental reset after staring at narrative outlines all week.",
      "The board game & cider idea sounds so fun. Count me in for Wingspan!"
    ]
  },
  {
    id: 'elena',
    name: 'Elena Rostova',
    age: 27,
    profession: 'Urban Botanist & Greenhouse Director',
    location: 'Lincoln Park • 2.5 miles away',
    verified: true,
    photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
    archetype: 'Nature Cultivator',
    tags: ['Rare Aroids', 'Cycling', 'Herbalism', 'Field Recording'],
    bio: 'Rescuing rare tropical plants and mapping city micro-forests. Looking for someone who notices how light hits tree canopies.',
    traits: {
      weekend: 'active_nature',
      conflict: 'direct_discussion',
      anchor: 'family_community',
      energyVibe: 'calm_reflective',
      intentTier4: 'serious_connection',
    },
    dateActivities: [
      {
        id: 'date_elena_1',
        title: 'Conservatory Fern Walk & Herbal Teas',
        tag: 'Serene • Lush Ambiance',
        icon: '🌿',
        description: 'Private morning stroll through the humid fern room at Garfield Park Conservatory followed by herbal infusion.',
        matchNote: 'Unwind amidst 300-year-old palms and tranquil waterfalls.'
      },
      {
        id: 'date_elena_2',
        title: 'Lakeshore Bike Cruise & Sunset Gelato',
        tag: 'Breezy • Scenic Vista',
        icon: '🚲',
        description: 'Easy 4-mile golden hour ride along the water path with stops for artisanal pistachio gelato.',
        matchNote: 'Capitalizes on your shared weekend outdoor vitality.'
      },
      {
        id: 'date_elena_3',
        title: 'Farmers Market Tastings & Home Cooked Brunch',
        tag: 'Gourmet • Warm Warmth',
        icon: '🥐',
        description: 'Sample wild berry jams and local sourdough at Green City Market on Saturday morning.',
        matchNote: 'Perfect alignment on slow weekend rhythms.'
      }
    ],
    icebreakers: [
      "What is the rarest plant in your personal conservatory collection?",
      "Urban micro-forests are so underrated. Where is your favorite hidden green spot?",
      "Looks like we both recharge outdoors rather than in crowded clubs!"
    ],
    simulatedReplies: [
      "Definitely my variegated Monstera obliqua—it took 2 years to propagate properly!",
      "Garfield Park Conservatory is pure magic on rainy weekday mornings.",
      "That farmers market brunch idea is 100% my love language."
    ]
  },
  {
    id: 'julian',
    name: 'Julian Mercer',
    age: 29,
    profession: 'Documentary Filmmaker & Sound Recordist',
    location: 'Pilsen • 4.1 miles away',
    verified: true,
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
    archetype: 'Observational Artist',
    tags: ['Super 8 Film', 'Ambient Sound', 'Night Markets', 'Bespoke Coffee'],
    bio: 'Capturing stories about forgotten neighborhood diners and hidden soundscapes. Believer in long walks with zero agenda.',
    traits: {
      weekend: 'social_cultural',
      conflict: 'direct_discussion',
      anchor: 'creative_autonomy',
      energyVibe: 'curious_analytical',
      intentTier4: 'serious_connection',
    },
    dateActivities: [
      {
        id: 'date_julian_1',
        title: 'Pilsen Mural Walk & Authentic Churros',
        tag: 'Vibrant • Cultural Immersion',
        icon: '🎨',
        description: 'Walk past 16th Street street-art murals and stop for fresh hot churros con chocolate.',
        matchNote: 'Engaging, colorful visual stimuli to spark storytelling.'
      },
      {
        id: 'date_julian_2',
        title: 'Analog Darkroom / Polaroid Photo Stroll',
        tag: 'Playful • Hands-On Nostalgia',
        icon: '📷',
        description: 'Share a pack of Polaroid film shooting each other and interesting architectural textures.',
        matchNote: 'Creative collaboration that creates instant tangible memories.'
      },
      {
        id: 'date_julian_3',
        title: 'Hidden Mezcal Speakeasy & Vinyl Sessions',
        tag: 'Intimate • Night Vibe',
        icon: '🍸',
        description: 'Dimly lit booths with hand-selected Oaxacan mezcal tasting flights and ambient electronica.',
        matchNote: 'Matches your nighttime cultural exploration rhythm.'
      }
    ],
    icebreakers: [
      "What neighborhood soundscape has surprised you the most while recording?",
      "Super 8 film has such an unmatched texture. What are you filming currently?",
      "The algorithm says we both value creative autonomy above conventional career ladders!"
    ],
    simulatedReplies: [
      "The rumble of the elevated Blue Line tracks at 2 AM has the most hypnotic bass frequency.",
      "Working on a short doc about a 90-year-old tailor who still hand-stitches jazz suits.",
      "The Polaroid photo stroll sounds ridiculously fun—I'll bring my vintage SX-70 camera!"
    ]
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CANDIDATES };
}
