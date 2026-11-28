# AmBEr — *see chemistry*

An interactive 3D chemistry learning platform for Class 11 and Class 12 students preparing for **CBSE/ISC Boards**, **JEE Main & Advanced**, and **NEET-UG**. Instead of memorising flat textbook diagrams and numbers, AmBEr lets you inspect molecules in 3D, manipulate reaction variables in real time, and connect macroscopic observations to submicroscopic behaviour and symbolic equations.

---

## Key Features

- **Bond Theatre (`H₂O` & VSEPR)**
  - Begins with a 3D WebGL intro (`Genesis`) and transitions into a scroll-driven **Bond Theatre** showing why water bends at `104.5°` instead of `109.5°`.
  - Toggle lone pairs, scrub the `∠HOH` bond angle live, and compare **Macroscopic**, **Submicroscopic** (3D electron cloud & orbitals), and **Symbolic** views side by side.
- **Molecule Lab**
  - Enter any molecular formula (e.g. `NH3`, `SF6`, `XeF4`, `C6H6`, `C2H5OH`) to watch it assemble electron-by-electron.
  - Builds single-centre VSEPR and diatomic molecules offline and fetches 3D conformers from **PubChem** for larger compounds, rendered with **3Dmol.js** (ball-and-stick, sticks, space-filling, van der Waals surface, and atom labels).
  - Includes reaction animations (*How it is made*), molar mass breakdown, and key NCERT/JEE reactions.
- **NCERT Chapter Studios (Class 11 & 12)**
  - Follows the rationalised NCERT chapter list (9 chapters in Class 11, 10 in Class 12) with switchable **CBSE**, **JEE**, and **NEET** exam lenses.
  - Dedicated full-screen interactive modules:
    - **Orbital Forge**: 3D `s`, `p`, and `d` orbital probability clouds and `sp` / `sp²` / `sp³` hybridisation morphing.
    - **Entropy Arena**: Live particle microstate simulation ($S = k \ln W$) and $\Delta G = \Delta H - T\Delta S$ spontaneity plotter.
    - **Curly Arrow Studio**: $S_N1$ vs. $S_N2$ mechanism animator with solvent/substrate controls and energy profile.
    - **Complex Builder**: 3D coordination complex builder with IUPAC naming, crystal-field splitting, spin-only magnetic moment, and isomerism.
    - **Prereq Map**: Dependency graph and diagnostic quiz to pinpoint missing foundational concepts.
    - **13 additional chapter labs**: Mole Machine, Periodic Pulse, Le Chatelier Lab, Oxidation Detective, Conformer Spinner, Raoult's Mixer, Cell Builder, Rate Racer, Transition Palette, Acidity & Lucas, Test-Tube Bench, Amine Bench, and Peptide Builder.
  - **PYQ-Style Practice**: Exam-pattern questions (JEE Main, JEE Advanced, NEET, CBSE) with explanations in every module.
- **AmBEr Doubt Solver (AI Tutor)**
  - Press `D` or click **Doubt Solver** to ask Class 11–12 chemistry questions.
  - Powered by `/api/chat` (`api/chat.ts`), which queries **Groq** first and automatically falls back to **Gemini**, keeping API keys strictly on the server.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8
- **3D & Visualisation**: Three.js (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`), `3dmol`
- **Animation & Audio**: GSAP + ScrollTrigger, Lenis smooth scroll, Tone.js
- **Backend / Serverless**: `api/chat.ts` (served by Vite middleware in development/preview and as a Vercel Function in production)

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables (for the Doubt Solver)

Copy `.env.example` to `.env` and add at least one API key:

```env
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_gemini_api_key
```

Optional model overrides:

```env
# GROQ_MODEL=openai/gpt-oss-120b
# GEMINI_MODEL=gemini-flash-latest
```

> **Note:** When deploying to Vercel, add `GROQ_API_KEY` and/or `GEMINI_API_KEY` in **Project Settings → Environment Variables** (enable both **Production** and **Preview** if testing preview URLs), then **Redeploy**.

### 3. Run locally

```bash
npm run dev
```

Open `http://localhost:5173/` in your browser.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server with `/api/chat` middleware |
| `npm run build` | Type-check (`tsc -b`) and build production assets into `dist/` |
| `npm run preview` | Preview the production build locally (also serves `/api/chat`) |
| `npm run lint` | Run `oxlint` across the project |

---

## Project Structure

```text
├── api/
│   └── chat.ts          # Server-side Groq + Gemini handler for /api/chat
├── public/
│   └── audio/           # Intro soundtrack (intro.mp3)
├── src/
│   ├── chem/            # Formula parser, element data, VSEPR/PubChem/complex builders
│   ├── App.tsx          # Main page, Bond Theatre, and chapter grid
│   ├── Genesis.tsx      # 3D WebGL intro sequence
│   ├── Lab.tsx          # Molecule Lab & reaction animator
│   ├── Viewer.tsx       # Full-screen chapter module viewer + PYQ section
│   ├── ChatBot.tsx      # AmBEr Doubt Solver UI
│   └── ...              # Interactive chapter studios & 3D renderers
├── vite.config.ts       # Vite config with /api/chat dev/preview middleware
└── .env.example         # Environment variable template
```

---

## License

MIT — see [LICENSE](LICENSE).
