# Krishi Sahayak Kendra

Krishi Sahayak Kendra is a full-stack agriculture support platform built to make everyday farming decisions a little easier and a lot more informed. The idea behind the project is simple: bring practical digital tools for farmers, buyers, and administrators into one place instead of scattering them across multiple apps, forms, and portals.

This project combines crop advisory tools, mandi-oriented price assistance, government scheme discovery, multilingual support, marketplace workflows, and dashboard experiences for different user roles. The goal is not just to look modern, but to solve real agricultural coordination problems in a way that feels accessible.

## Why this project exists

Farmers often need to switch between different channels for crop guidance, pricing, buyer communication, and government scheme information. Buyers need a clearer way to discover produce and connect directly with sellers. Administrators need a clean view of activity, adoption, and operational status.

Krishi Sahayak Kendra tries to bring those pieces together into one connected system.

## What the platform includes

- A responsive landing page that introduces the product clearly
- Login and registration flows for different user roles
- Seller and buyer dashboards
- Admin dashboard with monitoring and analytics views
- AI-assisted tools for agriculture workflows
- Government scheme browsing
- IoT dashboard support
- Multilingual interface support
- Marketplace-oriented product and purchase flows
- PWA support for a better mobile experience

## Core features

### Farmer / Seller side

- Create an account and set location details
- Add crop or product listings
- View listed products and incoming orders
- Use AI tools like price prediction, soil analysis, and disease detection
- Access agriculture-related guidance in a simpler UI

### Buyer side

- Browse available produce
- Filter and search products
- Contact sellers
- Place purchases
- Track order history

### Admin side

- View platform-level stats
- Review farmer activity
- Monitor IoT-related status blocks
- Check expert consultation request flows
- Use dashboard cards and visual summaries for a quick overview

### Additional tools

- Government schemes section for farmer awareness
- Language selection and multilingual experience
- Market snapshot support
- Theme toggle and mobile-friendly UI behavior

## Tech stack

### Frontend

- Vite
- Vanilla JavaScript
- CSS

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose

### Supporting services

- Gemini API integration
- Translation support
- Data.gov.in market data endpoints

## Project structure

```text
krishi-sahayak-kendra/
  public/
  server/
    config/
    data/
    middlewares/
    models/
    routes/
    utils/
  src/
    api/
    assets/
    components/
    i18n/
    pages/
    styles/
    utils/
  index.html
  package.json
  vite.config.js
```

## Local setup

### 1. Clone the repository

```bash
git clone https://github.com/its-vaibhavpandit/-krishi-shayak-kendra.git
cd -krishi-shayak-kendra
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file using `.env.example` as reference.

Example keys used in this project:

```env
GEMINI_API_KEY=your_gemini_key_here
PLANT_DISEASE_API_KEY=your_kindwise_crop_or_plant_disease_key_here
GOOGLE_TRANSLATE_API_KEY=your_google_translate_key_here
KEY_ENCRYPTION_SECRET=your_long_random_secret_here
PORT=8787
PRODUCT_PRICE_SUGGESTION_ENDPOINT=https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24
LIVE_MARKET_SNAPSHOT_ENDPOINT=https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070
DATA_GOV_API_KEY=your_data_gov_api_key_here
```

### 4. Start the backend

```bash
npm run dev:server
```

### 5. Start the frontend

In a new terminal:

```bash
npm run dev
```

The Vite frontend runs on `http://localhost:5173` by default and proxies API requests to the backend.

## Build for production

```bash
npm run build
```

## Key frontend areas

- `src/pages` contains route-level screens
- `src/components` contains shared UI pieces
- `src/styles` contains the design system and page styling
- `src/i18n` contains translation dictionaries
- `src/api` contains frontend-side API integrations

## Key backend areas

- `server/routes` contains modular API routes
- `server/models` contains MongoDB schemas
- `server/middlewares` contains auth and request guards
- `server/utils` contains shared helpers and response utilities

## Current direction

This project is focused on improving:

- UI completeness
- role-based dashboard quality
- responsive behavior on mobile devices
- accessibility and usability
- smoother API integration on the frontend
- a more connected farmer-to-buyer workflow

## Notes

- This repository uses a modular Express backend.
- Frontend and backend are kept separate in structure, but work together through proxied API routes.
- The project includes both demo-friendly UI sections and practical workflow-oriented pages.

## Contributing

If you want to contribute, the best place to start is by picking one focused area:

- UI and responsive improvements
- dashboard UX
- API integration cleanup
- accessibility improvements
- multilingual polishing
- testing and stability

Small, clean changes are much easier to review and maintain than large mixed updates.

## License

This project is currently shared as an academic / portfolio-style build unless a separate license is added by the repository owner.

---

Built with the intention of making agriculture tech feel useful, local, and practical rather than overwhelming.
