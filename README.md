# Navink

A cloud-based remote printing service designed for university students and administrators. Navink bridges the gap between cloud file storage and local hardware printers, allowing students to seamlessly submit print jobs and administrators to manage queues and hardware endpoints efficiently.

## Features

### For Students
- **Authentication**: Secure login via Email or Google using Supabase Auth.
- **Print Wizard**: A step-by-step interface to upload documents, configure print settings (copies, color, etc.), and select target printers.
- **History & Tracking**: View past print requests and track current queue status.
- **Profile Management**: Manage student profiles and view printing policies.

### For Administrators
- **Dashboard & Analytics**: View system usage, active printers, and printing statistics using Recharts.
- **Queue Management**: Monitor, review, and control the active print queue.
- **Configuration**: Manage printing policies and system settings.

### The Print Agent
- **Hardware Integration**: A standalone Node.js agent (`print-agent`) that polls the Supabase queue and automatically routes documents to local physical printers using `pdf-to-printer`.

## Architecture

Navink is split into two primary components that communicate via a Supabase backend:

1. **Web Client (Frontend)**: A modern React application built with Vite. It handles all user interfaces for both students and admins. It communicates directly with Supabase for data fetching, file uploads (Storage), and authentication.
2. **Print Agent (Local Daemon)**: A Node.js script intended to run on the machine connected to the physical printers. It securely fetches pending jobs and signed URLs for documents, downloads them temporarily, and dispatches them to the correct local printer drivers.

## Tech Stack

- **Frontend Framework**: React 19, Vite
- **Styling & UI**: Tailwind CSS v4, Lucide React (Icons)
- **Animations**: GSAP (GreenSock)
- **Data Visualization**: Recharts
- **Backend & Auth**: Supabase (PostgreSQL, Auth, Storage)
- **Print Agent**: Node.js, `pdf-to-printer`, `supabase-js`

## Getting Started

### Prerequisites
- Node.js (v18+)
- A Supabase Project (Database, Storage, and Auth configured)

### 1. Web Application Setup
1. Clone the repository and navigate to the project root.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the root directory and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

### 2. Print Agent Setup
*Note: This should be run on the computer physically connected to the printers.*
1. Navigate to the `print-agent` directory.
2. Open `agent.js` and populate the config variables at the top with your Supabase credentials (a Service Role key is recommended for the agent).
3. Run the agent:
   ```bash
   node agent.js
   ```
