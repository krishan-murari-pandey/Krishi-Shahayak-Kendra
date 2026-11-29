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

## Contributors

- [Vaibhav Pandit](https://github.com/its-vaibhavpandit)
- [Pritam Ojha](https://github.com/pritamojha461)
- [Abhishek](https://github.com/Abhi5521)
- [Satyam](https://github.com/satyamssm)

## Contribution and work graph

```mermaid
flowchart TD
    C[Contributors] --> V[Vaibhav]
    C --> P[Pritam]
    C --> A[Abhishek]
    C --> S[Satyam]

    V --> W1
    P --> W2
    A --> W3
    S --> W4

    subgraph Work[Project work - 4 parts]
        W1[1. Frontend and user interface - Vaibhav]
        W2[2. Backend and API services - Pritam]
        W3[3. Agriculture features and data - Abhishek]
        W4[4. Testing, deployment and documentation - Satyam]
    end
```

Each contributor owns one of the four work areas.
