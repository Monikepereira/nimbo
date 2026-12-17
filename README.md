# Nimbo

A flight search and booking app, built as a fictional case study by Monike Pereira, from her UX Design Institute course project.

**Live:** https://monikepereira.github.io/nimbo/

## What is real and what is not
- **Real:** cities, airports and codes (from [OurAirports](https://ourairports.com/data/), public domain), routes and flight times based on real distances.
- **Fictional:** the Nimbo brand, the airlines (Brisk Air, Pipit Air, Orla Air, Solenne, Tidewing), prices and seats.
- **Payments:** only public test cards work (for example 4242 4242 4242 4242). No card is ever sent or stored.
- **Bookings** are saved only in your browser.
- **Nimbo Assistant** uses Google Gemini through a small Cloudflare Worker (`worker/`) and only knows the app's own fictional flights. When it is not available, a rule-based version answers.

## Run it
```
npm install --prefix app
npm run dev --prefix app      # http://localhost:5185
npm test --prefix app         # unit tests (Vitest)
npm run test:e2e --prefix app # browser tests (Playwright)
```

Built with React, Vite, TypeScript and Tailwind CSS. Destination photos from Unsplash, credited in the app (More, About Nimbo).
