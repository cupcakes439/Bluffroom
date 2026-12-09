# BluffRoom

A real-time multiplayer social deduction party game built with **React**, **Tailwind CSS**, and **Supabase**. Create a room, share the link with friends anywhere in the world, and figure out who is bluffing—no downloads or accounts required.

---

## How to Play

1. **Create or Join a Room:** One player creates a room to generate a unique 4-letter room code and shareable link. Friends join directly from their browser using a nickname.
2. **Pick a Category:** The host selects a global word pack (e.g., *Places*, *Food & Drink*, *Jobs*, or *Pop Culture*) and starts the round.
3. **Secret Reveal:** Every player receives the **same secret word** on their screen—except **one random Imposter**, who only sees *"You are the Imposter."*
4. **Interrogate & Bluff:** Players take turns asking subtle questions to prove they know the secret word without giving it away, while the Imposter blends in.
5. **Vote:** Everyone votes on who they think the Imposter is. If the Imposter gets caught, they get one final guess at the secret word to steal the win.

---

## Features

* **Zero-Friction Multiplayer:** No signups or app installs—players join instantly via room code or link.
* **Live State Sync:** Powered by Supabase Postgres Realtime for instant lobby updates, phase transitions, and live voting.
* **Session Persistence:** Keeps players connected to their active room even if they refresh their browser.
* **Mobile-First UI:** Dark-mode interface designed for quick phone play in group chats, calls, or in-person hangouts.

---

## 🛠️ Tech Stack

* **Frontend:** React (Vite), Tailwind CSS, Lucide Icons
* **Backend & Realtime:** Supabase (PostgreSQL + Realtime Subscriptions + Row Level Security)

---

## Local Setup

### 1. Clone the repository
```bash
git clone [https://github.com/cupcakes439/Bluffroom.git](https://github.com/cupcakes439/Bluffroom.git)
cd Bluffroom
npm install