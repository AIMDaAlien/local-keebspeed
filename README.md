# TypingLab - Local Typing Speed Trainer

Privacy-focused offline typing speed trainer (keybr.com clone) that works on Windows/Mac/Android.

## Current Status: MVP Phase Complete ✅

### Implemented Components

#### Core Engine
- ✅ `useTypingEngine` hook - High-performance keystroke tracking (<16ms latency)
- ✅ `keystrokeTracker.ts` - Event handling with circular buffer
- ✅ `metrics.ts` - WPM/accuracy calculations (research-backed formulas)

#### UI Components
- ✅ `TypingArea` - Text display with GPU-accelerated cursor (CSS transforms)
- ✅ `PerformanceHUD` - Real-time metrics display (vsync-aligned updates)
- ✅ `App.tsx` - Functional MVP with start/reset flow

#### Data Layer
- ✅ IndexedDB schema (`schema.ts`)
- ✅ Database wrapper (`db.ts`)
- ✅ CRUD operations (`operations.ts`)
- ✅ Export/import functionality (`export.ts`)

#### Algorithms
- ✅ Adaptive lesson generation (`adaptive.ts`)
- ✅ Phonetic text generator (`textGenerator.ts`)
- ✅ N-gram frequency data (`ngrams.json`, `phonotactics.json`)

### Tech Stack (Nov 2025)
- React 19
- TypeScript 5.7
- Vite 6.0.1
- Tailwind CSS 4.0 (beta)
- IndexedDB (via idb 8.0.1)
- Zustand 5.0.2

### Design System
- **Fonts**: Ubuntu (UI), JetBrains Mono (typing area)
- **Colors**: Lavender accent (#E6E6FA), Greyscale base
- **Theme**: Dark mode primary

### Performance Targets
- ✅ Input latency: <16ms (keystroke to acknowledge)
- ✅ VSync alignment: requestAnimationFrame for all UI updates
- ✅ Font preloading: Zero FOUT
- ✅ Target: 60fps sustained during typing

## Quick Start

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Development

### Project Structure
```
src/
├── components/       # React UI components
├── hooks/           # Custom React hooks
├── lib/
│   ├── algorithms/  # Adaptive lesson generation
│   ├── engine/      # Keystroke tracking
│   └── storage/     # IndexedDB layer
├── types/           # TypeScript definitions
├── data/            # Static data (n-grams, phonotactics)
└── utils/           # Helper functions
```

### Research-Backed Thresholds
Based on Perplexity research (Nov 2025):
- Unlock new key: 35 WPM + 95% accuracy + 20 samples
- Confidence formula: `(key_wpm - 12) / (35 - 12)`, clamped [0,1]
- Session length: 15-20 minutes optimal
- Progression: Start with home row (asdf-jkl;), then by frequency

## Next Steps

### Phase 2: Full Integration
- [ ] Connect adaptive algorithm to UI
- [ ] Implement keyboard visualization component
- [ ] Add settings panel (target WPM, theme toggle)
- [ ] Progressive key introduction system
- [ ] Session history tracking

### Phase 3: PWA Features
- [ ] Service worker with Workbox
- [ ] Offline-first caching strategy
- [ ] Install prompt UI
- [ ] Update notifications
- [ ] Web app manifest

### Phase 4: Enhanced Features
- [ ] Progress charts (Chart.js/Recharts)
- [ ] Daily challenge mode
- [ ] Code practice mode (programming symbols)
- [ ] Japanese support (romaji → hiragana/katakana)
- [ ] Custom text import

## License
Private - All rights reserved

## Research Attribution
Typing pedagogy and adaptive algorithm design based on extensive research compiled via Perplexity Pro (Nov 2025), synthesizing 100+ academic sources on typing speed training, spaced repetition, and phonotactic constraints.
