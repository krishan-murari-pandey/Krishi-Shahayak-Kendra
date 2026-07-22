# Krishi Sahayak Kendra

Krishi Sahayak Kendra is a web platform for farmers, buyers, and agricultural sellers. It brings crop listings, mandi prices, weather, government schemes, farm tools, and advisory services into one place.

## Features

- Farmer-to-buyer crop marketplace
- Crop pricing and market snapshots
- Soil and crop-disease guidance
- Weather updates and IoT farm monitoring
- Government scheme directory
- Voice support and multiple Indian languages
- Buyer, seller, and admin dashboards

## Tech stack

- Frontend: Vite, JavaScript, CSS
- Backend: Node.js and Express
- Database: MongoDB, with local fallback data for development

## Run locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Start the API separately when needed:

```bash
npm run dev:server
```

The API runs at `http://localhost:8787` by default.

## Configuration

Copy `.env.example` to `.env` and add the values needed for your environment. Keep secrets and database credentials out of Git.

## Build

```bash
npm run build
npm run preview
```
