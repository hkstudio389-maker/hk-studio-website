# HK STUDIO Official Channel Website

This project is designed to show public uploads from **only** `@hkstudio4381`.

## Run locally
1. Install Node.js 18 or newer.
2. Open a terminal in this project folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Create a Google Cloud project, enable **YouTube Data API v3**, create an API key, and put it in `.env` as `YOUTUBE_API_KEY`.
6. Run `npm start`.
7. Open `http://localhost:3000`.

## Channel-only guarantee
The server resolves `@hkstudio4381` with `channels.list(forHandle)`, reads that channel's uploads playlist, and then verifies each returned video's `channelId` against the resolved channel ID. The browser does not use global YouTube search. Search filters only the videos returned by this channel-only endpoint.

The server refreshes its cached channel data every five minutes. YouTube API quota limits apply.

## Shorts note
The YouTube Data API does not provide a definitive Shorts classification field. The Shorts tab currently uses `#shorts` in a video's title or description as a practical indicator. All listed items still come from the official channel uploads playlist.

## AI assistant
The AI chat widget is included. To enable live AI responses, configure `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`) on the server. Without this key, the website explains that the AI service is not configured. Never put API keys in browser JavaScript.

## Deployment
Deploy the Node.js app to a host that supports environment variables and Node.js (for example, a Node hosting platform). Set `YOUTUBE_API_KEY` and optional AI variables in the host's secret/environment settings. Do not publish `.env`.
