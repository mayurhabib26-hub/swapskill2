# SwapSkill 2.0

Peer-to-peer student skill exchange platform built with a **React (Vite)** frontend, **Node.js + Express** backend, **MongoDB Atlas** persistence, and **Socket.IO** for real-time communication.

## Features
- **Time-Banking Architecture**: New accounts receive 2 starter credits. A 30-, 60-, or 90-minute lesson costs 2, 4, or 6 credits. Booking reserves credits in escrow, and both participants confirm completion to pay the teacher. Teacher cancellations and approved no-show reports return credits to the learner. Credits never expire or convert to cash.
- **Real-Time Messaging (Socket.IO)**:
  - Instant live messaging across connected clients
  - Real-time online/offline presence indicators
  - Live typing indicator ("... is typing") with debounced broadcast
  - Read receipts with visual confirmation (single vs. double checkmark)
  - Real-time session status change notifications
- **Cinematic Auth Experience**: Dual-panel login and signup pages with rotating fluid-art imagery and glassmorphic form cards.
- **MongoDB Atlas Integration**: Mongoose stores messages, profiles, sessions, and credits. SwapSkill catches up when its live connection returns.
- **3D Tilted Grid Hero**: 3D cylindrical carousel showcasing student skill disciplines.
- **Dynamic Floating Navbar**: Morphing glassmorphism sticky navigation.
- **Icy Blue & Deep Midnight Palette**: Clean, modern glassmorphic aesthetics.

## Tech Stack
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS + Framer Motion + Lucide React + Lenis + Socket.IO Client
- **Backend**: Node.js + Express + Socket.IO + Mongoose (MongoDB Atlas)
- **Tooling**: tsx, concurrently, dotenv

## Getting Started

Select **Host a Session** to open the form. Add your lesson details, available times, and a Google Meet link, then publish it to **Explore Skills**. Learners can open the listing and choose a time to request. Review their requests on the Host page. Confirmed bookings display the meeting link on both participants’ dashboards.

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Both Backend & Frontend Concurrently
```bash
npm run dev:all
```
- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Node.js + Socket.IO Backend**: [http://localhost:5000](http://localhost:5000)

For a hosted frontend, route both `/api` and `/socket.io` to the Express server, including WebSocket upgrades and Socket.IO HTTP polling. If the frontend and backend use separate origins, set `VITE_BACKEND_URL` to the Express server's origin before building the frontend.

### 3. Other Available Scripts
- `npm run dev` — Start Vite frontend dev server only (port 5173)
- `npm run server` — Start Node.js backend server only (port 5000)
- `npm run seed` — Seed initial mock data directly into MongoDB Atlas
- `npm run build` — TypeScript check and production frontend build
..
