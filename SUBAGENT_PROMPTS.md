# CLAUDE CODE WEB - SUBAGENT PROMPTS

Repository: https://github.com/AIMDaAlien/local-keebspeed
Branch Strategy: Each subagent works on feature branch, then PR to main

---

## SUBAGENT 1: ADAPTIVE LESSON INTEGRATION

**Branch:** `feature/adaptive-integration`

**Context:**
Core adaptive algorithm exists in `src/lib/algorithms/`. Currently UI uses static text. Need to wire up dynamic lesson generation.

**Tasks:**
1. Create `src/hooks/useAdaptiveLessons.ts`
   - Hook that generates lessons based on user stats
   - Calls `generateLessonConfig()` and `generateValidatedLesson()`
   - Returns current lesson text and progression state

2. Update `App.tsx`:
   - Replace `SAMPLE_TEXT` with dynamic lesson from hook
   - Show "Unlock next key!" notification when threshold reached
   - Display active letters being practiced

3. Create `src/components/ProgressIndicator.tsx`:
   - Shows which keys are active vs mastered
   - Visual confidence bars per key
   - Next key unlock countdown

**Files to Modify:**
- `src/App.tsx`
- `src/hooks/useAdaptiveLessons.ts` (new)
- `src/components/ProgressIndicator.tsx` (new)

**Acceptance Criteria:**
- Lesson text changes dynamically based on user performance
- New keys unlock when all active keys hit 35 WPM + 95% accuracy + 20 samples
- User sees clear progression feedback

**Estimated Time:** 2-3 hours

---

## SUBAGENT 2: STORAGE PERSISTENCE

**Branch:** `feature/storage-integration`

**Context:**
IndexedDB layer fully built in `src/lib/storage/`. Not connected to UI yet. Need to persist sessions and stats.

**Tasks:**
1. Create `src/hooks/useStorage.ts`:
   - Initialize DB on app mount
   - Provide functions to save/load sessions
   - Handle export/import JSON

2. Update `useTypingEngine`:
   - Save session to IndexedDB on completion
   - Update per-key stats after each session
   - Return session ID for later reference

3. Create `src/components/SessionHistory.tsx`:
   - Display last 10 sessions with WPM/accuracy
   - Show progress chart (can use simple SVG for MVP)
   - Export data button

4. Add user profile creation:
   - First-time user flow
   - Set target WPM preference
   - Generate user ID (crypto.randomUUID())

**Files to Modify:**
- `src/hooks/useStorage.ts` (new)
- `src/hooks/useTypingEngine.ts`
- `src/App.tsx`
- `src/components/SessionHistory.tsx` (new)

**Acceptance Criteria:**
- Sessions persist across page reloads
- Stats accumulate over time
- Export button downloads JSON file with all data
- Import restores previous stats

**Estimated Time:** 2-3 hours

---

## SUBAGENT 3: KEYBOARD VISUALIZATION

**Branch:** `feature/keyboard-visual`

**Context:**
Need visual keyboard component showing which keys are active in current lesson.

**Tasks:**
1. Create `src/components/KeyboardDisplay.tsx`:
   - QWERTY layout with proper key positioning
   - Highlight active keys in lavender
   - Dim inactive keys in greyscale
   - Show target key for current character (pulse animation)
   - Responsive layout (scales on smaller screens)

2. Create `src/components/HandGuide.tsx`:
   - Visual finger positioning guide
   - Show which finger should press current key
   - Color-coded by finger (optional for MVP)

3. Update `App.tsx`:
   - Add keyboard visualization below typing area
   - Pass current target key for highlighting
   - Toggle to show/hide keyboard

**Files to Modify:**
- `src/components/KeyboardDisplay.tsx` (new)
- `src/components/HandGuide.tsx` (new, optional)
- `src/App.tsx`

**Design Requirements:**
- Use Ubuntu font for key labels
- Lavender (#E6E6FA) for active keys
- Neutral-700 for inactive keys
- Smooth CSS transitions (300ms)
- GPU-accelerated animations (transform only)

**Acceptance Criteria:**
- Keyboard displays correct QWERTY layout
- Active keys clearly highlighted
- Current target key pulses
- Works on desktop and tablet screens

**Estimated Time:** 2-3 hours

---

## SUBAGENT 4: PWA SETUP

**Branch:** `feature/pwa-complete`

**Context:**
Vite PWA plugin configured but service worker not registered. Need full offline capability.

**Tasks:**
1. Create `src/registerSW.ts`:
   - Register service worker from vite-plugin-pwa
   - Handle update available event
   - Skip waiting on user confirmation

2. Update `src/main.tsx`:
   - Call `registerSW()` after React mount
   - Set up update listeners

3. Create `src/components/UpdatePrompt.tsx`:
   - Toast notification for updates
   - "Update Now" button
   - Auto-dismiss after 10 seconds

4. Create `src/components/OfflineIndicator.tsx`:
   - Small icon showing offline status
   - Use `navigator.onLine` API
   - Show in header corner

5. Test offline functionality:
   - Verify app loads from cache when offline
   - IndexedDB operations work offline
   - Service worker caches all assets

6. Add install prompt:
   - Detect `beforeinstallprompt` event
   - Show custom install button
   - Track install analytics (locally)

**Files to Modify:**
- `src/registerSW.ts` (new)
- `src/main.tsx`
- `src/components/UpdatePrompt.tsx` (new)
- `src/components/OfflineIndicator.tsx` (new)
- `src/App.tsx`

**Testing Checklist:**
- [ ] Works offline after first visit
- [ ] Updates prompt when new version available
- [ ] Install prompt appears on supported browsers
- [ ] All fonts/assets cached properly

**Estimated Time:** 2-3 hours

---

## SUBAGENT 5: SETTINGS PANEL

**Branch:** `feature/settings-ui`

**Context:**
Need settings panel for user preferences. Core `AppSettings` type already defined.

**Tasks:**
1. Create `src/components/Settings.tsx`:
   - Modal/drawer UI (use Tailwind)
   - Target WPM slider (10-100 range)
   - Theme toggle (dark/light)
   - Sound effects toggle
   - Show keyboard toggle
   - Font size selector (small/medium/large)
   - Reset stats button (with confirmation)

2. Create `src/hooks/useSettings.ts`:
   - Load settings from IndexedDB
   - Save settings on change
   - Provide setter functions
   - Default values from research (35 WPM target)

3. Update `src/App.tsx`:
   - Settings button in header
   - Apply theme to root element
   - Pass settings to typing engine
   - Font size affects typing area

4. Add sound effects (optional for MVP):
   - Keystroke sound (short click)
   - Error sound (subtle beep)
   - Complete sound (success chime)
   - Use Web Audio API
   - Preload sounds to avoid latency

**Files to Modify:**
- `src/components/Settings.tsx` (new)
- `src/hooks/useSettings.ts` (new)
- `src/App.tsx`
- `src/styles/index.css` (theme variables)

**Design Requirements:**
- Modal overlay with blur backdrop
- Lavender accent for active selections
- Smooth transitions (200ms)
- Keyboard accessible (Esc to close)

**Acceptance Criteria:**
- Settings persist across sessions
- Theme applies immediately
- Target WPM affects adaptive algorithm
- Reset button clears all data after confirmation

**Estimated Time:** 2-3 hours

---

## INTEGRATION NOTES

### Branch Merge Order (Recommended):
1. Storage (needed by others)
2. Adaptive Integration (core feature)
3. Settings (affects behavior)
4. Keyboard Visual (enhancement)
5. PWA (final polish)

### Testing After Each Merge:
```bash
npm run build
npm run preview  # Test production build
```

### Performance Targets (Maintain):
- Input latency: <16ms
- 60fps during typing
- No layout thrashing
- Fonts fully cached

### Code Review Checklist:
- [ ] TypeScript strict mode passes
- [ ] No console errors/warnings
- [ ] Proper error handling
- [ ] Accessible (keyboard nav works)
- [ ] Mobile responsive
- [ ] Performance maintained

---

## RUNNING SUBAGENTS

**In Claude Code Web:**
1. Open project from GitHub repo
2. Create new chat for each subagent
3. Copy relevant prompt from above
4. Let subagent work on feature branch
5. Review PR before merging

**Parallel Work:**
- Subagents 1, 2, 3 can run parallel (different files)
- Subagent 4 depends on none
- Subagent 5 depends on Subagent 2 (storage)

**Estimated Total Time:** 10-15 hours for all 5 subagents (can complete in 1-2 days with parallel work)
