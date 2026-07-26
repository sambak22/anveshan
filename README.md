# ANVESHAN Intelligence Platform — Final Deployment Package

## Netlify CLI Deployment
1. Install Node.js 18+
2. Unzip this folder
3. Run: npm install -g netlify-cli
4. In this folder run: npm install
5. Run: netlify login
6. Run: netlify init
7. Set key: netlify env:set GEMINI_API_KEY "your-api-key"
8. Build: npm run build
9. Deploy: netlify deploy --prod

## Included fixes
- Gemini-only AI proxy with resilient model fallback chain
- Larger dashboard font sizes
- Slower Live Intel ticker
- Middle East and Europe categories
- AI Analyst / AI Assessment prompts expanded to include Key Actors, Sentiment Analysis, Forecast, and Event Photos

## v8.4.0 updates
- AI Assessment & Custom AI reports rebuilt as structured dossiers: Headline, Date, Country, Executive Summary, Highlights, Annotated Photos from Open Source, Military Relevance, Strategic Impact on India, Forecast (24h/72h/7d/15d), AI Confidence Score, Original Source Link — bold+underlined headings, open-source photo grid, ANVESHAN branding retained
- AI Analyst custom-search feature embedded directly inside SIGINT and SCIENCE & TECH tabs (toggle button), in addition to the standalone AI Analyst tab
- Firecrawl SIGINT/S&T doctrine implemented: 10 trusted defence/S&T publications, full technology-area keyword classification, weighted AI ranking (Technical/Operational/Military/Source/Recency/Cross-source for SIGINT; Innovation/Technical/Military/Operational/Source/Recency for S&T), 80+ score threshold, 90% similarity deduplication, content filtering (excludes opinion/political/entertainment/consumer/sponsored content)
