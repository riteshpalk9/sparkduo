import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('Error: MONGODB_URI not found in server/.env');
  process.exit(1);
}

async function matchJohnAndRit() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected successfully.');

    const db = mongoose.connection.db;
    const usersCol = db.collection('users');
    const matchesCol = db.collection('matches');
    const messagesCol = db.collection('messages');

    // 1. Fetch John Doe and Rit from users collection
    const johnUser = await usersCol.findOne({
      $or: [{ id: 'usr_john_doe' }, { email: 'john.doe@sparkduo.app' }]
    });

    const ritUser = await usersCol.findOne({
      $or: [{ id: 'usr_1792843734001' }, { email: 'riteshpal333@gmail.com' }, { name: 'Rit' }]
    });

    if (!johnUser) {
      console.error('Could not find John Doe in users collection.');
      process.exit(1);
    }
    if (!ritUser) {
      console.error('Could not find Rit in users collection.');
      process.exit(1);
    }

    console.log(`Found John Doe: ${johnUser.id} (${johnUser.name})`);
    console.log(`Found Rit: ${ritUser.id} (${ritUser.name})`);

    // 2. Adjust indexes on matches collection:
    // Drop single-field 'id_1' unique index if it exists, replace with compound { id: 1, userId: 1 }
    const indexes = await matchesCol.indexes();
    const hasOldIdIndex = indexes.some(idx => idx.name === 'id_1' && idx.unique);
    if (hasOldIdIndex) {
      console.log('Dropping old single unique index id_1 on matches...');
      try {
        await matchesCol.dropIndex('id_1');
      } catch (err) {
        console.warn('Index drop note:', err.message);
      }
    }

    await matchesCol.createIndex({ id: 1, userId: 1 }, { unique: true });
    console.log('Ensured compound unique index { id: 1, userId: 1 } on matches.');

    // 3. Build candidate representations for both users
    const ritCandidate = {
      id: ritUser.id,
      name: ritUser.name || 'Rit',
      age: ritUser.age || 28,
      profession: ritUser.profession || 'Software Developer',
      location: ritUser.location || 'Chicago, IL',
      verified: true,
      photo: ritUser.photo || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      archetype: 'Curious Analytical',
      tags: ['Software Engineering', 'Open Source', 'Specialty Coffee', 'Tactile Tech'],
      bio: 'Building thoughtful digital spaces by day, exploring city acoustics and coffee spots by weekend. Looking for intentional conversation.',
      traits: {
        weekend: ritUser.preferences?.weekend || 'active_nature',
        conflict: ritUser.preferences?.conflict || 'direct_discussion',
        anchor: ritUser.preferences?.anchor || 'creative_autonomy',
        energyVibe: 'grounded_creative',
        intentTier4: ritUser.preferences?.tier4Intent || 'serious_connection',
      },
      compatibility: {
        overall: 96,
        tier1: 98,
        tier2: 95,
        tier3: 94,
        tier4: 97,
      },
      dateActivities: [
        {
          id: 'date_rit_1',
          title: 'Artisanal Pour-Over & Tech Philosophy Walk',
          tag: 'Low-Pressure • High Conversation',
          icon: '☕',
          description: 'Grab single-origin pour-overs at Wormhole Coffee and discuss creative projects along the 606 trail.',
          matchNote: 'Matches your shared creative autonomy and direct communication style.'
        },
        {
          id: 'date_rit_2',
          title: 'Architectural Light Walk & Skyline Sunset',
          tag: 'Visual Exploration • Relaxed Pace',
          icon: '📸',
          description: 'Explore golden hour shadows along the Chicago Riverwalk, finishing with casual craft drinks.',
          matchNote: 'Blends visual curiosity with unhurried conversation.'
        },
        {
          id: 'date_rit_3',
          title: 'Acoustic Jazz & Casual Japanese Tapas',
          tag: 'Evening Vibe • Unhurried',
          icon: '🎷',
          description: 'An intimate evening with analog jazz acoustics and small plates in West Loop.',
          matchNote: 'Zero everyday distractions, pure intentional connection.'
        }
      ],
      icebreakers: [
        'Saw your background in software and photography—what project are you most passionate about right now?',
        'We both value direct, same-day discussion when things come up. Huge green flag!',
        'Coffee walk or evening acoustic jazz lounge for a first meetup?'
      ]
    };

    const johnCandidate = {
      id: johnUser.id,
      name: johnUser.name || 'John Doe',
      age: johnUser.age || 28,
      profession: johnUser.profession || 'Architectural Photographer & Visual Strategist',
      location: johnUser.location || 'Chicago, IL',
      verified: true,
      photo: johnUser.photo || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      archetype: 'Creative Minimalist',
      tags: ['Architectural Photography', 'Daylight Spaces', 'Slow Pour-Over', 'Minimalist Aesthetics'],
      bio: 'Capturing light and quiet architectural spaces. Focused on intentional living, honest communication, and unhurried connections.',
      traits: {
        weekend: johnUser.preferences?.weekend || 'slow_morning',
        conflict: johnUser.preferences?.conflict || 'direct_discussion',
        anchor: johnUser.preferences?.anchor || 'creative_autonomy',
        energyVibe: 'calm_reflective',
        intentTier4: johnUser.preferences?.tier4Intent || 'serious_connection',
      },
      compatibility: {
        overall: 96,
        tier1: 98,
        tier2: 95,
        tier3: 94,
        tier4: 97,
      },
      dateActivities: [
        {
          id: 'date_john_1',
          title: 'Architectural Light Walk & Skyline Sunset',
          tag: 'Visual Exploration • Golden Hour',
          icon: '📸',
          description: 'Walk through daylight ironwork spaces in downtown Chicago followed by sunset pour-overs.',
          matchNote: 'Syncs with your creative autonomy and aesthetic eye.'
        },
        {
          id: 'date_john_2',
          title: 'Artisanal Pour-Over & Tech Philosophy Walk',
          tag: 'Low-Pressure • Conversation Flow',
          icon: '☕',
          description: 'Explore quiet coffee spots and discuss interesting systems and creative projects.',
          matchNote: 'Perfect unhurried first date.'
        },
        {
          id: 'date_john_3',
          title: 'Intimate Vinyl Listening Bar & Craft Drinks',
          tag: 'Atmospheric • Acoustic Calm',
          icon: '🎷',
          description: 'Analog jazz acoustics on tube amps with relaxing drinks.',
          matchNote: 'Zero everyday distractions.'
        }
      ],
      icebreakers: [
        'What kind of daylight spaces or city architecture inspire you the most?',
        'We both have 96% compatibility in creative autonomy and direct communication!',
        'Would love to do a quiet coffee walk or check out the listening bar!'
      ]
    };

    const matchId = 'match_john_rit';
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7-day intentional window
    const now = new Date();

    // 4. Upsert Match for John Doe
    await matchesCol.updateOne(
      { id: matchId, userId: johnUser.id },
      {
        $set: {
          id: matchId,
          userId: johnUser.id,
          candidateId: ritUser.id,
          candidate: ritCandidate,
          matchedAt: now,
          expiresAt: expiresAt,
          source: 'Mutual Intentional Spark (96% Sync)',
          status: 'active',
          unreadCount: 1,
          dateRankings: {
            hasConsensus: false,
            userRankings: []
          },
          updatedAt: now
        },
        $setOnInsert: {
          createdAt: now
        }
      },
      { upsert: true }
    );
    console.log(`✓ Match created for John Doe -> Rit (Match ID: ${matchId})`);

    // 5. Upsert Match for Rit
    await matchesCol.updateOne(
      { id: matchId, userId: ritUser.id },
      {
        $set: {
          id: matchId,
          userId: ritUser.id,
          candidateId: johnUser.id,
          candidate: johnCandidate,
          matchedAt: now,
          expiresAt: expiresAt,
          source: 'Mutual Intentional Spark (96% Sync)',
          status: 'active',
          unreadCount: 1,
          dateRankings: {
            hasConsensus: false,
            userRankings: []
          },
          updatedAt: now
        },
        $setOnInsert: {
          createdAt: now
        }
      },
      { upsert: true }
    );
    console.log(`✓ Match created for Rit -> John Doe (Match ID: ${matchId})`);

    // 6. Ensure initial welcome icebreaker message exists
    const existingMsg = await messagesCol.findOne({ matchId: matchId });
    if (!existingMsg) {
      await messagesCol.insertOne({
        id: 'msg_welcome_' + Date.now(),
        matchId: matchId,
        sender: 'system',
        type: 'text',
        text: '✨ Mutual Connection! John Doe & Rit matched with 96% alignment in Creative Autonomy & Direct Communication. Break the ice with a message, voice note, or Voice Vibe Check 📞',
        timestamp: new Date().toISOString(),
        reactions: {},
        read: true,
        createdAt: now,
        updatedAt: now
      });
      console.log('✓ Initial welcome message created in chat transcript.');
    } else {
      console.log('Initial messages already present in chat transcript.');
    }

    console.log('\n=============================================');
    console.log('SUCCESS! John Doe and Rit are now officially matched in MongoDB!');
    console.log(`Match ID: ${matchId}`);
    console.log('Both users will see each other in their SparkDuo Matches tab.');
    console.log('=============================================\n');

  } catch (err) {
    console.error('Error matching users:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

matchJohnAndRit();

