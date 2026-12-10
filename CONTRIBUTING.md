# Contributing to Krishi Sahayak Kendra

Thank you for your interest in improving **Krishi Sahayak Kendra**.

## Development Workflow

1. Fork or branch from the main development branch (`git checkout -b feature/your-feature`).
2. Install dependencies (`npm install`) and configure a local `.env` from `.env.example`.
3. Keep changes focused, preserve existing API contracts, and verify with `npm run build` before committing.

## Security & Code Guidelines

- **Never commit secrets:** Do not commit `.env`, `.env.local`, `iot_config.py`, Wi-Fi credentials, MongoDB URIs, JWT secrets, or API keys.
- **Keep private API calls server-side:** Never expose third-party API keys in `VITE_*` browser variables or frontend bundles.
- **Validate all inputs:** Backend routes and IoT telemetry endpoints must reject malformed or out-of-range payloads.
- **Hardware safety:** Never raise the ESP32 `PUMP_MAX_TIME` safety cap or introduce unauthenticated remote pump actuation without physical hardware interlocks.
