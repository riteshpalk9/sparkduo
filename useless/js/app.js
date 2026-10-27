/**
 * SparkDuo Main Application Controller
 * Handles state, view routing, swipe gestures, countdown timers, chat, and date planner
 */

// Application Global State
const APP_STATE = {
  activeTab: 'deck',
  activeCandidateIndex: 0,
  calibrationScore: 70, // Starts at 70%, unlocks Duo at 80% or 3+ swipes
  swipesCount: 0,
  duoUnlocked: false,
  duoOnlyMode: false, // User Answer 2: Duo-only mode toggle
  duoEnabled: true,
  blindModeActive: false, // Optional blind-date reveal toggle
  swipedHistory: [],
  swipedArchetypes: {},
  userPreferences: {
    weekend: 'slow_morning',
    conflict: 'direct_discussion',
    anchor: 'creative_autonomy',
  },
  timers: {
    maya: 47 * 3600 + 48 * 60 + 15,
    liam: 46 * 3600 + 12 * 60 + 50,
  },
  chatMessages: {
    maya: [
      { sender: 'system', text: '⚡ SparkDuo Algorithm paired you and Maya based on 94% compatibility.' },
      { sender: 'system', text: '⏳ 48-Hour clock active. Break the ice before the match cycles!' },
    ],
    liam: [
      { sender: 'system', text: '⚡ SparkDuo Algorithm paired you and Liam based on 91% compatibility.' },
      { sender: 'system', text: '⏳ 48-Hour clock active. Break the ice before the match cycles!' },
    ],
  },
  dateProposalState: {}, // Stores date activity ranking state per candidate
  activeChatCandidate: null,
  activeDrawerCandidate: null,
};

// Hydrate from Onboarding Profile if available
try {
  const savedProfile = localStorage.getItem('sparkduo_user_profile');
  if (savedProfile) {
    const p = JSON.parse(savedProfile);
    if (p.weekend) APP_STATE.userPreferences.weekend = p.weekend;
    if (p.conflict) APP_STATE.userPreferences.conflict = p.conflict;
    if (p.anchor) APP_STATE.userPreferences.anchor = p.anchor;
  }
} catch (e) {
  console.warn('Profile hydration error:', e);
}

// UI Helpers
function showToast(message, icon = '⚡') {
  const toast = document.getElementById('toastNotification');
  const toastText = document.getElementById('toastText');
  const toastIcon = document.getElementById('toastIcon');
  if (!toast || !toastText) return;

  toastIcon.textContent = icon;
  toastText.textContent = message;
  toast.classList.remove('opacity-0', 'translate-y-4');
  toast.classList.add('opacity-100', 'translate-y-0');

  setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', 'translate-y-4');
  }, 2800);
}

function formatCountdown(seconds) {
  if (seconds <= 0) return '00h 00m 00s';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`;
}

// Tab Switching
function switchTab(tabName) {
  // If in Duo-Only mode and user tries to switch to deck, redirect to duo
  if (APP_STATE.duoOnlyMode && tabName === 'deck') {
    tabName = 'duo';
    showToast('Duo-Only Intentional Mode is active. Swipe deck is hidden.', '🧘');
  }

  APP_STATE.activeTab = tabName;

  const views = {
    deck: document.getElementById('viewSwipeDeck'),
    duo: document.getElementById('viewSmartDuo'),
    chats: document.getElementById('viewChatsHub'),
    profile: document.getElementById('viewProfile'),
    chatScreen: document.getElementById('viewChatScreen'),
  };

  // Hide all views
  Object.values(views).forEach(v => {
    if (v) v.classList.add('hidden');
  });

  // Reset tab button highlight styles
  const tabButtons = {
    deck: document.getElementById('navTabSwipe'),
    duo: document.getElementById('navTabDuo'),
    chats: document.getElementById('navTabChats'),
    profile: document.getElementById('navTabProfile'),
  };

  Object.entries(tabButtons).forEach(([key, btn]) => {
    if (!btn) return;
    if (key === tabName) {
      btn.classList.add('text-rose-500', 'font-extrabold');
      btn.classList.remove('text-slate-400');
    } else {
      btn.classList.remove('text-rose-500', 'font-extrabold');
      btn.classList.add('text-slate-400');
    }
  });

  if (views[tabName]) {
    views[tabName].classList.remove('hidden');
    views[tabName].classList.add('animate-fade-in');
  }

  if (tabName === 'duo') {
    renderSmartDuoMatches();
  }
  if (tabName === 'profile') {
    renderProfileScreen();
  }
}

// Render Profile & Settings screen
function renderProfileScreen() {
  try {
    const raw = localStorage.getItem('sparkduo_user_profile');
    if (raw) {
      const p = JSON.parse(raw);
      const nameEl = document.getElementById('profileDisplayNameAge');
      const profEl = document.getElementById('profileDisplayProfession');
      const locEl = document.getElementById('profileDisplayLocation');
      const bioEl = document.getElementById('profileDisplayBio');
      if (nameEl && p.name) nameEl.textContent = `${p.name}, ${p.age || 27}`;
      if (profEl && p.profession) profEl.textContent = p.profession;
      if (locEl && p.location) locEl.innerHTML = `<i class="fa-solid fa-location-dot text-[9px] text-slate-400"></i><span>${p.location} • Active</span>`;
      if (bioEl && p.bio) bioEl.textContent = `"${p.bio}"`;
    }
  } catch (e) {
    console.warn('Profile screen render error:', e);
  }
}

// Calibration UI Updates
function updateCalibrationUI() {
  const score = APP_STATE.calibrationScore;
  const bar = document.getElementById('deckCalibrationBar');
  const text = document.getElementById('deckCalibrationText');
  const headerScore = document.getElementById('headerCalibrationScore');
  const gateBanner = document.getElementById('calibrationGateBanner');

  if (bar) bar.style.width = `${score}%`;
  if (text) text.textContent = `${score}%`;
  if (headerScore) headerScore.textContent = `${score}%`;

  // Check calibration unlock gate (Phase 1 from User Answer 2)
  if (score >= 80 || APP_STATE.swipesCount >= 3) {
    if (!APP_STATE.duoUnlocked) {
      APP_STATE.duoUnlocked = true;
      if (gateBanner) gateBanner.classList.add('hidden');
      const duoBadge = document.getElementById('navDuoUnlockBadge');
      if (duoBadge) duoBadge.classList.remove('hidden');
      showToast('🎉 Calibration Gate passed! Your 2 Curated Matches are ready.', '✨');
      triggerPushNotification();
    }
  }
}

// Swipe Deck Rendering
function renderSwipeDeck() {
  const candidate = CANDIDATES[APP_STATE.activeCandidateIndex];
  const nextCandidate = CANDIDATES[(APP_STATE.activeCandidateIndex + 1) % CANDIDATES.length];

  const mainCard = document.getElementById('swipeActiveCard');
  const photo = document.getElementById('activeCardPhoto');
  const nameAge = document.getElementById('activeCardNameAge');
  const profession = document.getElementById('activeCardProfession');
  const location = document.getElementById('activeCardLocation');
  const archetype = document.getElementById('activeCardArchetype');
  const bio = document.getElementById('activeCardBio');
  const tagsContainer = document.getElementById('activeCardTags');

  const underPhoto = document.getElementById('underCardPhoto');
  if (underPhoto && nextCandidate) {
    underPhoto.src = nextCandidate.photo;
  }

  if (!candidate) {
    if (mainCard) {
      mainCard.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center p-6 text-center bg-white rounded-3xl">
          <div class="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center text-3xl mb-3 shadow-inner">⚡</div>
          <h3 class="text-base font-bold text-slate-800">Deck Calibrated!</h3>
          <p class="text-xs text-slate-500 mt-1 max-w-[240px]">You've reviewed all immediate deck profiles. Switch to your curated Smart Duo for high-compatibility matches.</p>
          <button onclick="switchTab('duo')" class="mt-4 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-spark-gradient1 to-spark-gradient2 text-white text-xs font-bold shadow-md hover:opacity-95 transition-all">
            View Your Smart Duo
          </button>
        </div>
      `;
    }
    return;
  }

  if (photo) photo.src = candidate.photo;
  if (nameAge) nameAge.textContent = `${candidate.name}, ${candidate.age}`;
  if (profession) profession.textContent = candidate.profession;
  if (location) location.textContent = candidate.location;
  if (archetype) archetype.textContent = candidate.archetype;
  if (bio) bio.textContent = candidate.bio;

  if (tagsContainer) {
    tagsContainer.innerHTML = '';
    candidate.tags.forEach(tag => {
      const span = document.createElement('span');
      span.className = 'px-2 py-0.5 rounded-lg bg-white/20 backdrop-blur-md text-[10px] font-semibold text-white border border-white/30';
      span.textContent = tag;
      tagsContainer.appendChild(span);
    });
  }

  // Handle Blind Mode toggle appearance
  if (photo) {
    if (APP_STATE.blindModeActive) {
      photo.classList.add('blind-mode-blur-heavy');
    } else {
      photo.classList.remove('blind-mode-blur-heavy');
    }
  }
}

// Swipe Actions
function handleSwipe(action) {
  const candidate = CANDIDATES[APP_STATE.activeCandidateIndex];
  if (!candidate) return;

  APP_STATE.swipesCount++;
  APP_STATE.swipedHistory.push({ candidateId: candidate.id, action });

  // Record archetype affinity
  if (!APP_STATE.swipedArchetypes[candidate.archetype]) {
    APP_STATE.swipedArchetypes[candidate.archetype] = { likes: 0, passes: 0 };
  }
  if (action === 'like' || action === 'super') {
    APP_STATE.swipedArchetypes[candidate.archetype].likes++;
  } else {
    APP_STATE.swipedArchetypes[candidate.archetype].passes++;
  }

  // Boost calibration score with each swipe
  APP_STATE.calibrationScore = Math.min(100, APP_STATE.calibrationScore + 5);
  updateCalibrationUI();

  // Animation feedback
  const card = document.getElementById('swipeActiveCard');
  if (card) {
    const animationClass = action === 'like' ? 'translate-x-32 rotate-6 opacity-0' :
      action === 'super' ? '-translate-y-32 scale-90 opacity-0' : '-translate-x-32 -rotate-6 opacity-0';
    card.classList.add(...animationClass.split(' '), 'transition-all', 'duration-300');

    setTimeout(() => {
      card.classList.remove(...animationClass.split(' '), 'transition-all', 'duration-300');
      APP_STATE.activeCandidateIndex = (APP_STATE.activeCandidateIndex + 1) % CANDIDATES.length;
      renderSwipeDeck();
    }, 300);
  }

  const icons = { pass: '✕', like: '❤️', super: '⚡' };
  showToast(`${action === 'super' ? 'Super Sparked' : action === 'like' ? 'Liked' : 'Passed'} ${candidate.name}`, icons[action]);
}

// Smart Duo Rendering
function renderSmartDuoMatches() {
  const topTwo = MatchingEngine.getTopTwo(APP_STATE.userPreferences, CANDIDATES);
  const container = document.getElementById('smartDuoCardsContainer');
  if (!container) return;

  container.innerHTML = '';

  topTwo.forEach(c => {
    const seconds = APP_STATE.timers[c.id] || (48 * 3600);
    const card = document.createElement('div');
    card.className = 'bg-white rounded-3xl p-3 shadow-card border border-slate-200/80 mb-3 transition-all hover:border-rose-200';
    card.innerHTML = `
      <div class="relative w-full h-48 rounded-2xl overflow-hidden mb-2.5">
        <img src="${c.photo}" alt="${c.name}" class="w-full h-full object-cover ${APP_STATE.blindModeActive ? 'blind-mode-blur-medium' : ''}">
        <div class="absolute inset-0 card-gradient-overlay"></div>
        
        <!-- Live Countdown Tag -->
        <div class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-slate-900/85 backdrop-blur-md border border-amber-400/40 text-amber-300 text-[10px] font-extrabold flex items-center space-x-1 shadow-timer">
          <span>⏳</span>
          <span id="cardTimer-${c.id}">${formatCountdown(seconds)}</span>
        </div>

        <!-- Compatibility Score Badge -->
        <div class="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-spark-gradient1 to-spark-gradient2 text-white text-[11px] font-black shadow-glow flex items-center space-x-1">
          <span>⚡</span>
          <span>${c.overallScore}% MATCH</span>
        </div>

        <!-- Profile Details in Gradient -->
        <div class="absolute bottom-2.5 left-3 right-3 text-white">
          <div class="flex items-center space-x-1.5">
            <h3 class="text-sm font-extrabold tracking-tight">${c.name}, ${c.age}</h3>
            ${c.verified ? '<i class="fa-solid fa-circle-check text-sky-400 text-xs"></i>' : ''}
          </div>
          <p class="text-[11px] text-slate-200 truncate">${c.profession}</p>
        </div>
      </div>

      <!-- Action Buttons Row -->
      <div class="grid grid-cols-3 gap-2 pt-1">
        <button onclick="openBreakdownDrawer('${c.id}')" class="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center space-x-1 transition-colors">
          <i class="fa-solid fa-chart-simple text-[10px] text-rose-500"></i>
          <span>Trait Math</span>
        </button>

        <button onclick="handleExtendTimer('${c.id}')" class="px-2 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200/70 text-amber-800 text-[11px] font-bold flex items-center justify-center space-x-1 transition-colors">
          <i class="fa-solid fa-clock-rotate-left text-[10px] text-amber-600"></i>
          <span>+24h</span>
        </button>

        <button onclick="openChatScreen('${c.id}')" class="px-2 py-2 rounded-xl bg-gradient-to-r from-spark-gradient1 to-spark-gradient2 text-white text-[11px] font-extrabold shadow-sm hover:opacity-95 flex items-center justify-center space-x-1 transition-all">
          <i class="fa-solid fa-message text-[10px]"></i>
          <span>Chat</span>
        </button>
      </div>
    `;
    container.appendChild(card);
  });
}

// Trait Math Breakdown Drawer
function openBreakdownDrawer(candidateId) {
  const candidate = CANDIDATES.find(c => c.id === candidateId) || CANDIDATES[0];
  APP_STATE.activeDrawerCandidate = candidate;

  const matchData = MatchingEngine.computeCompatibility(APP_STATE.userPreferences, candidate);
  const drawer = document.getElementById('breakdownDrawer');
  const backdrop = document.getElementById('breakdownDrawerBackdrop');

  // Populate drawer elements
  document.getElementById('drawerCandidatePhoto').src = candidate.photo;
  document.getElementById('drawerCandidateNameAge').textContent = `${candidate.name}, ${candidate.age}`;
  document.getElementById('drawerCandidateProfession').textContent = candidate.profession;
  document.getElementById('drawerMatchScore').textContent = `${matchData.overallScore}%`;
  document.getElementById('drawerChemistryThesis').textContent = matchData.thesis;

  // Breakdown dimension bars
  const b = matchData.breakdown;
  document.getElementById('barCoreAnchor').style.width = `${b.coreAnchor}%`;
  document.getElementById('valCoreAnchor').textContent = `${b.coreAnchor}%`;

  document.getElementById('barConflict').style.width = `${b.conflictStyle}%`;
  document.getElementById('valConflict').textContent = `${b.conflictStyle}%`;

  document.getElementById('barRevealed').style.width = `${b.revealedSwipe}%`;
  document.getElementById('valRevealed').textContent = `${b.revealedSwipe}%`;

  document.getElementById('barRhythm').style.width = `${b.weekendRhythm}%`;
  document.getElementById('valRhythm').textContent = `${b.weekendRhythm}%`;

  document.getElementById('barIntent').style.width = `${b.activeIntent}%`;
  document.getElementById('valIntent').textContent = `${b.activeIntent}%`;

  // Show drawer
  if (drawer && backdrop) {
    backdrop.classList.remove('hidden');
    drawer.classList.remove('translate-y-full');
  }
}

function closeBreakdownDrawer() {
  const drawer = document.getElementById('breakdownDrawer');
  const backdrop = document.getElementById('breakdownDrawerBackdrop');
  if (drawer && backdrop) {
    drawer.classList.add('translate-y-full');
    setTimeout(() => {
      backdrop.classList.add('hidden');
    }, 250);
  }
}

// Active Chat Screen
function openChatScreen(candidateId) {
  const candidate = CANDIDATES.find(c => c.id === candidateId);
  if (!candidate) return;

  APP_STATE.activeChatCandidate = candidate;

  // Update chat header
  document.getElementById('chatHeaderPhoto').src = candidate.photo;
  document.getElementById('chatHeaderName').textContent = candidate.name;
  document.getElementById('chatHeaderScore').textContent = `${MatchingEngine.computeCompatibility(APP_STATE.userPreferences, candidate).overallScore}% Match`;
  document.getElementById('chatHeaderTimer').textContent = formatCountdown(APP_STATE.timers[candidate.id] || 48 * 3600);

  // Render Icebreaker Chips
  const icebreakerContainer = document.getElementById('chatIcebreakerChips');
  if (icebreakerContainer) {
    icebreakerContainer.innerHTML = '';
    candidate.icebreakers.forEach(text => {
      const chip = document.createElement('button');
      chip.className = 'px-2.5 py-1 rounded-xl bg-white border border-rose-200 text-rose-700 text-[10px] font-semibold shadow-2xs hover:bg-rose-50 hover:border-rose-400 transition-all text-left truncate shrink-0 max-w-[280px]';
      chip.textContent = `💡 ${text}`;
      chip.onclick = () => {
        document.getElementById('chatInputMessage').value = text;
        handleSendMessage();
      };
      icebreakerContainer.appendChild(chip);
    });
  }

  renderChatMessages();

  // Hide other views and show chat screen
  document.getElementById('viewSwipeDeck').classList.add('hidden');
  document.getElementById('viewSmartDuo').classList.add('hidden');
  document.getElementById('viewChatsHub').classList.add('hidden');
  document.getElementById('viewProfile').classList.add('hidden');
  document.getElementById('viewChatScreen').classList.remove('hidden');
}

function renderChatMessages() {
  const c = APP_STATE.activeChatCandidate;
  if (!c) return;

  const messages = APP_STATE.chatMessages[c.id] || [];
  const container = document.getElementById('chatMessagesContainer');
  if (!container) return;

  container.innerHTML = '';

  messages.forEach(m => {
    const div = document.createElement('div');
    if (m.sender === 'system') {
      div.className = 'text-center my-1.5';
      div.innerHTML = `<span class="text-[9px] text-amber-700 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-xl inline-block max-w-[90%] shadow-2xs">${m.text}</span>`;
    } else if (m.sender === 'user') {
      div.className = 'flex justify-end';
      div.innerHTML = `
        <div class="bg-gradient-to-r from-spark-gradient1 to-spark-gradient2 text-white text-xs font-medium py-2 px-3 rounded-2xl rounded-tr-xs max-w-[80%] shadow-2xs">
          ${m.text}
        </div>
      `;
    } else {
      div.className = 'flex justify-start';
      div.innerHTML = `
        <div class="bg-white border border-slate-200 text-slate-800 text-xs font-medium py-2 px-3 rounded-2xl rounded-tl-xs max-w-[80%] shadow-2xs">
          ${m.text}
        </div>
      `;
    }
    container.appendChild(div);
  });

  container.scrollTop = container.scrollHeight;
}

function handleSendMessage() {
  const input = document.getElementById('chatInputMessage');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  const c = APP_STATE.activeChatCandidate;
  if (!c) return;

  if (!APP_STATE.chatMessages[c.id]) APP_STATE.chatMessages[c.id] = [];
  APP_STATE.chatMessages[c.id].push({ sender: 'user', text });
  input.value = '';
  renderChatMessages();

  // Simulated candidate reply
  setTimeout(() => {
    const reply = c.simulatedReplies[Math.floor(Math.random() * c.simulatedReplies.length)];
    APP_STATE.chatMessages[c.id].push({ sender: c.id, text: reply });
    renderChatMessages();
    showToast(`${c.name} replied!`, '💬');
  }, 1200);
}

// Timer Extension
function handleExtendTimer(candidateId) {
  if (APP_STATE.timers[candidateId]) {
    APP_STATE.timers[candidateId] += 24 * 3600;
  }
  showToast('Timer extended by +24 hours! Extra time to connect.', '⏳');
  renderSmartDuoMatches();
}

// In-Person Date Proposal Engine Modal & Ranking
function openDatePlannerModal() {
  const c = APP_STATE.activeChatCandidate;
  if (!c) return;

  const modal = document.getElementById('datePlannerModal');
  const activitiesContainer = document.getElementById('datePlannerActivities');
  if (!modal || !activitiesContainer) return;

  activitiesContainer.innerHTML = '';

  // Render the 3 contextual date activities with ranking buttons
  c.dateActivities.forEach((act, idx) => {
    const actCard = document.createElement('div');
    actCard.className = 'p-3 rounded-2xl border border-slate-200 bg-white shadow-sm flex items-start space-x-3 mb-2.5 transition-all';
    actCard.innerHTML = `
      <div class="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center text-lg shrink-0">
        ${act.icon}
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold text-slate-800">${act.title}</h4>
          <span class="text-[9px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-md">${act.tag}</span>
        </div>
        <p class="text-[11px] text-slate-500 mt-0.5">${act.description}</p>
        <p class="text-[10px] text-amber-700 italic mt-1">${act.matchNote}</p>
        
        <!-- Priority Selection Radio/Buttons -->
        <div class="mt-2 flex items-center space-x-1.5">
          <span class="text-[10px] font-bold text-slate-400">Your Priority:</span>
          <button type="button" onclick="selectDatePriority('${act.id}', 1)" id="btnRank-${act.id}-1" class="date-rank-btn px-2 py-0.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-slate-100">#1 Top</button>
          <button type="button" onclick="selectDatePriority('${act.id}', 2)" id="btnRank-${act.id}-2" class="date-rank-btn px-2 py-0.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-slate-100">#2 Middle</button>
          <button type="button" onclick="selectDatePriority('${act.id}', 3)" id="btnRank-${act.id}-3" class="date-rank-btn px-2 py-0.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-slate-100">#3 Alternate</button>
        </div>
      </div>
    `;
    activitiesContainer.appendChild(actCard);
  });

  // Pre-select initial order
  window.currentDateRankings = {
    [c.dateActivities[0].id]: 1,
    [c.dateActivities[1].id]: 2,
    [c.dateActivities[2].id]: 3,
  };
  refreshDateRankButtonStyles();

  modal.classList.remove('hidden');
}

function selectDatePriority(activityId, rank) {
  if (!window.currentDateRankings) window.currentDateRankings = {};

  // Swap if another activity has this rank
  Object.keys(window.currentDateRankings).forEach(k => {
    if (window.currentDateRankings[k] === rank) {
      window.currentDateRankings[k] = window.currentDateRankings[activityId] || 3;
    }
  });

  window.currentDateRankings[activityId] = rank;
  refreshDateRankButtonStyles();
}

function refreshDateRankButtonStyles() {
  const c = APP_STATE.activeChatCandidate;
  if (!c || !window.currentDateRankings) return;

  c.dateActivities.forEach(act => {
    const currentRank = window.currentDateRankings[act.id];
    [1, 2, 3].forEach(r => {
      const btn = document.getElementById(`btnRank-${act.id}-${r}`);
      if (!btn) return;
      if (r === currentRank) {
        btn.className = 'date-rank-btn px-2 py-0.5 rounded-lg bg-rose-500 text-white border border-rose-500 text-[10px] font-bold shadow-2xs';
      } else {
        btn.className = 'date-rank-btn px-2 py-0.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-slate-100';
      }
    });
  });
}

function submitDateRankings() {
  const c = APP_STATE.activeChatCandidate;
  if (!c || !window.currentDateRankings) return;

  // Build sorted array of activity IDs by user's ranking
  const userOrder = Object.entries(window.currentDateRankings)
    .sort((a, b) => a[1] - b[1])
    .map(entry => entry[0]);

  // Simulated candidate priority rankings (Candidate also ranks their favorites!)
  // E.g., candidate loves coffee or vinyl
  const candidateOrder = [c.dateActivities[0].id, c.dateActivities[2].id, c.dateActivities[1].id];

  const result = MatchingEngine.resolveDateActivityRanking(userOrder, candidateOrder, c.dateActivities);

  // Close modal
  document.getElementById('datePlannerModal').classList.add('hidden');

  // Inject date consensus celebration card into chat messages!
  const celebrationMessage = `
    🎉 DATE MATCH UNLOCKED!
    ${result.matchSummary}
    
    📍 Suggested Plan: ${result.winningActivity.title}
    ✨ Vibe: ${result.winningActivity.tag}
  `;

  APP_STATE.chatMessages[c.id].push({
    sender: 'system',
    text: celebrationMessage
  });

  renderChatMessages();
  showToast(`Consensus reached! ${result.winningActivity.title}`, '🎉');
}

// Notification Banner Trigger
function triggerPushNotification() {
  const banner = document.getElementById('pushNotificationBanner');
  if (banner) {
    banner.classList.remove('hidden');
    banner.classList.add('animate-slide-down');
  }
}

// Master Countdown Loop (Ticks every 1 second)
setInterval(() => {
  let updatedAny = false;
  Object.keys(APP_STATE.timers).forEach(id => {
    if (APP_STATE.timers[id] > 0) {
      APP_STATE.timers[id]--;
      updatedAny = true;
      const el = document.getElementById(`cardTimer-${id}`);
      if (el) el.textContent = formatCountdown(APP_STATE.timers[id]);
    }
  });

  // Active chat header timer update
  if (APP_STATE.activeChatCandidate) {
    const chatTimer = document.getElementById('chatHeaderTimer');
    if (chatTimer) {
      chatTimer.textContent = formatCountdown(APP_STATE.timers[APP_STATE.activeChatCandidate.id] || 0);
    }
  }
}, 1000);

// Initialize Application on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  renderSwipeDeck();
  updateCalibrationUI();
  renderProfileScreen();

  // Navigation Click Listeners
  document.getElementById('navTabSwipe').addEventListener('click', () => switchTab('deck'));
  document.getElementById('navTabDuo').addEventListener('click', () => switchTab('duo'));
  document.getElementById('navTabChats').addEventListener('click', () => switchTab('chats'));
  document.getElementById('navTabProfile').addEventListener('click', () => switchTab('profile'));

  // Swipe Action Buttons
  document.getElementById('btnPass').addEventListener('click', () => handleSwipe('pass'));
  document.getElementById('btnLike').addEventListener('click', () => handleSwipe('like'));
  document.getElementById('btnSuperSpark').addEventListener('click', () => handleSwipe('super'));
  document.getElementById('btnRewind').addEventListener('click', () => {
    if (APP_STATE.swipedHistory.length > 0) {
      APP_STATE.swipedHistory.pop();
      APP_STATE.activeCandidateIndex = (APP_STATE.activeCandidateIndex - 1 + CANDIDATES.length) % CANDIDATES.length;
      renderSwipeDeck();
      showToast('Rewound last swipe.', '⏪');
    }
  });

  // Daily Micro-Prompt Handlers
  const handleDailyAnswer = () => {
    document.getElementById('dailyPromptOptions').classList.add('hidden');
    document.getElementById('dailyPromptCompleted').classList.remove('hidden');
    APP_STATE.calibrationScore = Math.min(100, APP_STATE.calibrationScore + 10);
    updateCalibrationUI();
    showToast('Daily pulse saved! +10% calibration boost.', '✨');
    setTimeout(() => {
      document.getElementById('dailyPromptBar').classList.add('hidden');
    }, 2000);
  };
  document.getElementById('btnPromptOpt1').addEventListener('click', handleDailyAnswer);
  document.getElementById('btnPromptOpt2').addEventListener('click', handleDailyAnswer);
  document.getElementById('btnSkipDailyPrompt').addEventListener('click', () => {
    document.getElementById('dailyPromptBar').classList.add('hidden');
  });

  // Duo-Only Mode Toggle (Answer 2 from user!)
  const toggleDuoOnly = document.getElementById('toggleDuoOnlyMode');
  if (toggleDuoOnly) {
    toggleDuoOnly.addEventListener('change', (e) => {
      APP_STATE.duoOnlyMode = e.target.checked;
      const swipeNavTab = document.getElementById('navTabSwipe');
      if (APP_STATE.duoOnlyMode) {
        if (swipeNavTab) swipeNavTab.classList.add('opacity-40');
        switchTab('duo');
        showToast('Duo-Only Mode ON: Infinite swipe deck hidden.', '🧘');
      } else {
        if (swipeNavTab) swipeNavTab.classList.remove('opacity-40');
        showToast('Hybrid Coexistence ON: Swipe deck & Smart Duo active.', '⚡');
      }
    });
  }

  // Blind Mode Toggle
  const toggleBlindMode = document.getElementById('toggleBlindMode');
  if (toggleBlindMode) {
    toggleBlindMode.addEventListener('change', (e) => {
      APP_STATE.blindModeActive = e.target.checked;
      renderSwipeDeck();
      renderSmartDuoMatches();
      showToast(APP_STATE.blindModeActive ? 'Blind-Date Mode ON: Photos blurred.' : 'Blind-Date Mode OFF: Full photos visible.', '🕶️');
    });
  }

  // Header notifications & calibration click
  document.getElementById('btnHeaderBell').addEventListener('click', () => {
    document.getElementById('pushNotificationBanner').classList.toggle('hidden');
  });
  document.getElementById('btnClosePush').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('pushNotificationBanner').classList.add('hidden');
  });
  document.getElementById('pushNotificationBanner').addEventListener('click', () => {
    document.getElementById('pushNotificationBanner').classList.add('hidden');
    switchTab('duo');
  });

  // Drawer Close Button
  document.getElementById('btnCloseBreakdownDrawer').addEventListener('click', closeBreakdownDrawer);
  document.getElementById('breakdownDrawerBackdrop').addEventListener('click', closeBreakdownDrawer);

  // Chat Screen Controls
  document.getElementById('btnBackFromChat').addEventListener('click', () => switchTab('chats'));
  document.getElementById('btnSendChatMessage').addEventListener('click', handleSendMessage);
  document.getElementById('chatInputMessage').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSendMessage();
  });
  document.getElementById('btnOpenDatePlanner').addEventListener('click', openDatePlannerModal);
  document.getElementById('btnCloseDatePlanner').addEventListener('click', () => {
    document.getElementById('datePlannerModal').classList.add('hidden');
  });
  document.getElementById('btnSubmitDateRankings').addEventListener('click', submitDateRankings);

  // Tier 1 Baseline Survey Modal
  document.getElementById('btnRetakeBaselineSurvey').addEventListener('click', () => {
    document.getElementById('baselineModal').classList.remove('hidden');
  });
  document.getElementById('btnCloseBaselineModal').addEventListener('click', () => {
    document.getElementById('baselineModal').classList.add('hidden');
  });
  document.getElementById('baselineForm').addEventListener('submit', (e) => {
    e.preventDefault();
    APP_STATE.userPreferences.weekend = document.getElementById('selWeekend').value;
    APP_STATE.userPreferences.conflict = document.getElementById('selConflict').value;
    APP_STATE.userPreferences.anchor = document.getElementById('selAnchor').value;
    document.getElementById('baselineModal').classList.add('hidden');
    renderSmartDuoMatches();
    showToast('Tier 1 values saved! Recalculated top 2 matches.', '✨');
    switchTab('duo');
  });

  // Biweekly Pulse Modal
  document.getElementById('btnOpenPulseModal').addEventListener('click', () => {
    document.getElementById('pulseModal').classList.remove('hidden');
  });
  document.getElementById('btnClosePulseModal').addEventListener('click', () => {
    document.getElementById('pulseModal').classList.add('hidden');
  });
  ['btnPulse1', 'btnPulse2', 'btnPulse3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', () => {
        document.getElementById('pulseModal').classList.add('hidden');
        showToast('Tier 4 active badge verified for 14 days.', '💫');
      });
    }
  });

  // Reset demo
  document.getElementById('btnResetDemoData').addEventListener('click', () => {
    APP_STATE.activeCandidateIndex = 0;
    APP_STATE.calibrationScore = 70;
    APP_STATE.swipesCount = 0;
    APP_STATE.duoUnlocked = false;
    APP_STATE.duoOnlyMode = false;
    APP_STATE.swipedHistory = [];
    document.getElementById('calibrationGateBanner').classList.remove('hidden');
    document.getElementById('navDuoUnlockBadge').classList.add('hidden');
    if (toggleDuoOnly) toggleDuoOnly.checked = false;
    renderSwipeDeck();
    updateCalibrationUI();
    showToast('App demo data reset to fresh onboarding state.', '🔄');
    switchTab('deck');
  });
});
