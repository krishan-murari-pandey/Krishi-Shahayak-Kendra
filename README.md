# 🌾 Krishi Sahayak Kendra (कृषि सहायक केंद्र)

> A modern, full-stack MERN (MongoDB, Express, React, Node.js) web application empowering Indian farmers and agricultural traders with direct crop sales, live market mandi pricing, AI-driven soil and crop disease analytics, IoT farm sensor telemetry, multitalented voice AI guidance, and government scheme discovery.

---

## 🚀 Key Features

* **🌾 Direct Farmer-to-Buyer Marketplace**: List, manage, browse, and purchase agricultural produce directly without intermediaries.
* **🧠 AI Advisory Suite**:
  * **Price Predictor**: Real-time commodity rate suggestions powered by live Agmarknet / Mandi APIs and Gemini AI.
  * **Soil Health Analysis**: Soil suitability assessment and nutrient optimization.
  * **Crop Disease Detector**: Image-based plant pathogen diagnosis with treatment recommendations.
* **🎙️ Voice Assistant**: Multi-lingual voice assistance supporting English, Hindi, Punjabi, Marathi, Bengali, and regional languages.
* **📡 IoT Telemetry Integration**: Real-time soil moisture, air humidity, water pump control, and environmental telemetry monitoring.
* **📜 Government Schemes Directory**: Searchable repository of central and state agricultural support schemes.
* **⚡ Serverless-Ready Architecture**: Out-of-the-box Vercel deployment support with lazy Mongoose database connection caching.

---

## 🛠️ Technology Stack

* **Frontend**: React (Vite SPA), Modular CSS Tokens, Lucide Icons, Custom Hash Router.
* **Backend**: Node.js, Express.js (Modular Route Architecture), Helmet, Rate Limiter, CORS.
* **Database**: MongoDB (Mongoose ODM with local JSON fallback mode for offline dev).
* **AI & External Services**: Google Gemini API, Agmarknet Data.gov.in API, Kindwise / Plant.id Health API, Google Translate API.
* **Deployment**: Vercel (Serverless Edge Functions + Vite Static Build).

---

## ⚙️ Environment Configuration (`.env`)

Create a `.env` file in the root directory (refer to `.env.example`):

```env
# Server Configuration
PORT=8787
FRONTEND_URL=http://localhost:5173

# Database Connection
MONGODB_URI=mongodb://localhost:27017/krishi_sahayak_kendra

# Authentication & Encryption Secrets
JWT_SECRET=your_production_jwt_secret_min_32_chars
KEY_ENCRYPTION_SECRET=your_long_random_secret_here

# AI & API Integrations
GEMINI_API_KEY=your_google_gemini_api_key
DATA_GOV_API_KEY=your_data_gov_in_api_key
PLANT_DISEASE_API_KEY=your_kindwise_or_plant_id_api_key
GOOGLE_TRANSLATE_API_KEY=your_google_translate_api_key
```

---

## 💻 Local Development Setup

### 1. Prerequisites
* **Node.js**: v18.0.0 or higher
* **npm**: v9.0.0 or higher
* **MongoDB**: Local MongoDB server running or MongoDB Atlas cluster URI

### 2. Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/krishi-sahayak-kendra.git
cd krishi-sahayak-kendra

# Install dependencies
npm install
```

### 3. Running Development Servers

```bash
# Run both Frontend (Vite) and Backend API (Node Express) concurrently
npm run dev

# Or run frontend and backend separately:
npm run dev        # Starts Vite dev server at http://localhost:5173
npm run dev:server # Starts Node Express API server at http://localhost:8787
```

---

## 📦 Production Build & Testing

```bash
# Test Vite production compiler build
npm run build

# Start production server
npm run start
```

---

## 🌐 Deploying to Vercel

### Step-by-Step Vercel Deployment Guide

1. **Push your code to GitHub** (Ensure `.env` is **NOT** committed).
2. Log in to [Vercel Dashboard](https://vercel.com) and click **"New Project"**.
3. Import your `krishi-sahayak-kendra` GitHub repository.
4. Framework Preset: **Vite**.
5. Root Directory: `./` (leave blank / default).
6. **Environment Variables**: Add the following in the Vercel project settings:
   * `MONGODB_URI`: Your MongoDB Atlas connection URI (`mongodb+srv://...`).
   * `JWT_SECRET`: A long random secret key.
   * `GEMINI_API_KEY`: Your Gemini API key.
   * `FRONTEND_URL`: Your Vercel domain (e.g. `https://krishi-sahayak-kendra.vercel.app`).
7. Click **Deploy**. Vercel will automatically build the static frontend bundle and configure `api/index.js` as the serverless API handler.

---

## 🔒 Security Best Practices Implemented

* **Strict CORS & Proxy Headers**: Pre-configured origin checks and Express `trust proxy` enabled for edge functions.
* **Authentication & Role Authorization**: JWT middleware protecting mutation endpoints (`/api/products`, `/api/purchases`, `/api/expert`, `/api/admin`).
* **NoSQL Query Sanitization**: Regex parameter escaping preventing query injection attacks.
* **Zero Hardcoded Secrets**: Sensitive API keys and secrets stored strictly in environment variables.

---

## 📄 License

This project is open-source and licensed under the [MIT License](LICENSE).
