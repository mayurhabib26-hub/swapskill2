# SwapSkill 2.0

Peer-to-peer student skill exchange platform built with a **React (Vite)** frontend, **Node.js + Express** backend, **MongoDB Atlas** persistence, and **Socket.IO** for real-time communication.

## Features
- **Time-Banking Architecture**: Zero-cash, escrow-protected 1-credit exchange per 30-minute session.
- **Real-Time Messaging (Socket.IO)**:
  - Instant live messaging across connected clients
  - Real-time online/offline presence indicators
  - Live typing indicator ("... is typing") with debounced broadcast
  - Read receipts with visual confirmation (single vs. double checkmark)
  - Real-time session status change notifications
- **Cinematic Auth Experience**: Dual-panel login and signup pages with falcon video background and glassmorphic form cards.
- **MongoDB Atlas Integration**: Mongoose models with automatic fallback cache so the platform remains fully functional in all network conditions.
- **3D Tilted Grid Hero**: 3D cylindrical carousel showcasing student skill disciplines.
- **Dynamic Floating Navbar**: Morphing glassmorphism sticky navigation.
- **Icy Blue & Deep Midnight Palette**: Clean, modern glassmorphic aesthetics.

## Tech Stack
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS + Framer Motion + Lucide React + Lenis + Socket.IO Client
- **Backend**: Node.js + Express + Socket.IO + Mongoose (MongoDB Atlas)
- **Tooling**: tsx, concurrently, dotenv

## Getting Started

### 1. Environment Configuration
Copy `.env.example` to `.env` (or configure your MongoDB connection):
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/swapskill?retryWrites=true&w=majority
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Start Both Backend & Frontend Concurrently
```bash
npm run dev:all
```
- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Node.js + Socket.IO Backend**: [http://localhost:5000](http://localhost:5000)
- **Backend Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

### 4. Other Available Scripts
- `npm run dev` — Start Vite frontend dev server only (port 5173)
- `npm run server` — Start Node.js backend server only (port 5000)
- `npm run seed` — Seed initial mock data directly into MongoDB Atlas
- `npm run build` — TypeScript check and production frontend build
