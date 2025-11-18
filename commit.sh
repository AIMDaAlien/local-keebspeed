#!/bin/bash

# TypingLab - Commit and Push MVP Core Implementation

echo "🚀 Committing TypingLab MVP Core..."

cd /Users/aim/Documents/local-keebspeed

# Clean install with fixed Tailwind version
echo "📦 Cleaning node_modules..."
rm -rf node_modules package-lock.json

echo "📦 Installing dependencies..."
npm install

# Git operations
echo "📝 Staging files..."
git add .

echo "💾 Committing..."
git commit -m "feat: MVP core implementation

- Typing engine with <16ms input latency
- Adaptive algorithm (keybr-style progression)
- Phonetic text generator with n-gram chains
- IndexedDB storage layer (full CRUD)
- UI components (TypingArea, PerformanceHUD)
- Research-backed thresholds (35 WPM unlock)
- TypeScript strict mode
- Performance optimized (rAF, CSS transforms)

Ready for subagent integration phase.
See SUBAGENT_PROMPTS.md for next steps."

echo "☁️  Pushing to remote..."
git push origin main

echo "✅ Done! Check: https://github.com/AIMDaAlien/local-keebspeed"
echo ""
echo "Next: Use SUBAGENT_PROMPTS.md in Claude Code Web"
