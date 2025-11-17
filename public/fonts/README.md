# Fonts Directory

This directory should contain the following font files:

## Required Fonts

### Ubuntu (UI Font)
- `Ubuntu-Regular.woff2`
- `Ubuntu-Bold.woff2`

Download from: https://fonts.google.com/specimen/Ubuntu

### JetBrains Mono (Monospace Font)
- `JetBrainsMono-Regular.woff2`
- `JetBrainsMono-Bold.woff2`

Download from: https://www.jetbrains.com/lp/mono/

## Installation

1. Download the fonts from the links above
2. Convert to WOFF2 format if needed (use https://cloudconvert.com/ttf-to-woff2)
3. Place the .woff2 files in this directory
4. Font preloading is already configured in index.html

## Performance Note

Fonts are preloaded in index.html to prevent FOUT (Flash of Unstyled Text) and reduce initial render latency.
