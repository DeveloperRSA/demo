/**
 * UIController.js
 *
 * Controls every DOM overlay:
 *   • Loading screen  (progress bar)
 *   • Modal manager   (open/close any modal by ID)
 *   • About modal     (Billboard)
 *   • Chat UI         (Robot) — calls Anthropic API via claude.ai proxy
 *   • Fountain overlay (tech stack icons)
 *   • Project modal   (Projects Island)
 *   • Experience modal (Experience Island)
 *   • Achievement modal (Achievement Island)
 *   • Tooltip         (hover label)
 *   • Transition wipe (island switches)
 *   • HUD + back button
 *   • Island label
 */

import { ISLAND_CONFIG } from './SceneManager.js';

// ─────────────────────────────────────────────────────────────────────────────
//  CONTENT DATA
//  Keep all text content in one place so it's easy to update.
// ─────────────────────────────────────────────────────────────────────────────

const TECH_STACK = [
  { emoji: '⚛️',  name: 'React' },
  { emoji: '🟩',  name: 'Node.js' },
  { emoji: '🌐',  name: 'Three.js' },
  { emoji: '🐍',  name: 'Python' },
  { emoji: '🗃️',  name: 'MongoDB' },
  { emoji: '🐘',  name: 'PostgreSQL' },
  { emoji: '🐳',  name: 'Docker' },
  { emoji: '☁️',  name: 'AWS' },
  { emoji: '🎨',  name: 'Figma' },
  { emoji: '🔷',  name: 'TypeScript' },
  { emoji: '🎮',  name: 'WebGL' },
  { emoji: '📦',  name: 'Vite' },
];

const PROJECTS = {
  1: {
    title: 'Portfolio World',
    tags: ['Three.js', 'GSAP', 'WebGL', 'Vite'],
    description: `An immersive 3D portfolio experience built with Three.js and Blender.
Multiple islands, cinematic camera transitions, and a fully interactive
world that showcases projects, skills, and experience in a game-like environment.`,
    github: 'https://github.com/',
    live  : '#',
  },
  2: {
    title: 'E-Commerce Platform',
    tags: ['React', 'Node.js', 'MongoDB', 'Stripe'],
    description: `Full-stack e-commerce solution with real-time inventory management,
Stripe payment integration, admin dashboard, and a responsive storefront
built for performance with server-side rendering.`,
    github: 'https://github.com/',
    live  : '#',
  },
  3: {
    title: 'AI Chat Assistant',
    tags: ['Python', 'FastAPI', 'LangChain', 'React'],
    description: `Conversational AI assistant powered by LangChain with RAG (Retrieval
Augmented Generation). Supports document uploads, multi-turn conversation,
and custom knowledge bases.`,
    github: 'https://github.com/',
    live  : '#',
  },
  4: {
    title: 'Real-Time Dashboard',
    tags: ['Next.js', 'WebSockets', 'D3.js', 'PostgreSQL'],
    description: `Live analytics dashboard with WebSocket-driven data updates,
interactive D3.js visualisations, user authentication, and a
responsive layout built for monitoring applications.`,
    github: 'https://github.com/',
    live  : '#',
  },
  5: {
    title: 'Mobile Fitness App',
    tags: ['React Native', 'Firebase', 'TypeScript'],
    description: `Cross-platform fitness tracker with workout logging, progress charts,
nutrition tracking, and social features. Published on iOS and Android
with over 1 000 active users.`,
    github: 'https://github.com/',
    live  : '#',
  },
  6: {
    title: 'DevOps Pipeline',
    tags: ['Docker', 'GitHub Actions', 'Terraform', 'AWS'],
    description: `End-to-end CI/CD pipeline infrastructure with automated testing,
containerised deployments, Terraform-provisioned AWS resources,
and blue-green deployment strategies.`,
    github: 'https://github.com/',
    live  : '#',
  },
};

const EXPERIENCES = {
  1: {
    title      : 'Senior Full-Stack Developer',
    company    : 'TechCorp Solutions',
    period     : 'Jan 2023 – Present',
    description: `Led development of a microservices-based SaaS platform serving
10 000+ users. Architected the front-end in React with a custom
design system, and the back-end in Node.js with PostgreSQL.
Mentored junior developers and drove agile ceremonies.`,
    skills: ['React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS', 'TypeScript'],
  },
  2: {
    title      : 'Full-Stack Developer',
    company    : 'Creative Digital Agency',
    period     : 'Mar 2021 – Dec 2022',
    description: `Built bespoke web applications for clients across e-commerce,
media, and fintech. Delivered interactive 3D marketing experiences
using Three.js and WebGL, and integrated REST and GraphQL APIs.`,
    skills: ['Three.js', 'WebGL', 'GraphQL', 'MongoDB', 'Vue.js'],
  },
  3: {
    title      : 'Junior Developer',
    company    : 'StartUp Lab',
    period     : 'Jun 2019 – Feb 2021',
    description: `Joined as the first front-end hire and grew into full-stack
responsibilities. Contributed to an MVP that secured $1.2 M seed
funding. Worked closely with designers and product managers in a
fast-paced, iterative environment.`,
    skills: ['JavaScript', 'React', 'Python', 'MySQL', 'Figma'],
  },
};

const ACHIEVEMENTS = {
  1: {
    title : 'AWS Certified Solutions Architect',
    date  : 'October 2023',
    desc  : 'Passed the AWS Solutions Architect – Associate exam with a score of 890/1000, demonstrating expertise in cloud architecture, security, and cost optimisation.',
  },
  2: {
    title : 'Hackathon Winner — AfricaHacks 2022',
    date  : 'November 2022',
    desc  : 'Won first place among 300+ teams for an AI-powered crop disease detection app built in 48 hours using React Native, TensorFlow Lite, and Firebase.',
  },
  3: {
    title : 'Open Source Contribution',
    date  : 'Ongoing',
    desc  : 'Core contributor to a popular Three.js utility library with 2 000+ GitHub stars. Authored the GLB optimisation module and the texture atlas generator.',
  },
  4: {
    title : 'Speaker — JSConf Africa 2023',
    date  : 'August 2023',
    desc  : 'Delivered a 30-minute talk on "Building Cinematic 3D Portfolios with Three.js" to an audience of 400+ developers at JSConf Africa in Cape Town.',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
//  Chat system — calls the Anthropic API
// ─────────────────────────────────────────────────────────────────────────────
const CHAT_SYSTEM_PROMPT = `You are an AI assistant for Nomfundo Mtiyane's 3D portfolio website.
Be concise, friendly, and helpful. Answer questions about her skills, projects,
and experience. Keep answers under 3 sentences unless the user asks for more detail.
If asked anything unrelated to her portfolio, politely redirect the conversation.`;

// ─────────────────────────────────────────────────────────────────────────────
//  UIController
// ─────────────────────────────────────────────────────────────────────────────
export class UIController {
  constructor() {
    // DOM refs
    this._loadingScreen = document.getElementById('loading-screen');
    this._loadingBar    = document.getElementById('loading-bar');
    this._loadingLabel  = document.getElementById('loading-label');
    this._hud           = document.getElementById('hud');
    this._backBtn       = document.getElementById('back-btn');
    this._islandLabel   = document.getElementById('island-label');
    this._tooltip       = document.getElementById('tooltip');
    this._wipe          = document.getElementById('transition-wipe');
    this._chatMessages  = document.getElementById('chat-messages');
    this._chatInput     = document.getElementById('chat-input');
    this._chatSend      = document.getElementById('chat-send');
    this._iconGrid      = document.getElementById('icon-orbit-grid');

    /** Chat conversation history for the API */
    this._chatHistory = [];

    /** Callback assigned by InteractionController */
    this.onBackClick = null;

    this._bindEvents();
    this._buildFountainIcons();
  }

  // ─────────────────────────────────────────────────────────────────
  //  Loading screen
  // ─────────────────────────────────────────────────────────────────
  updateProgress(loaded, total, label) {
    const pct = Math.round((loaded / total) * 100);
    if (this._loadingBar)  this._loadingBar.style.width  = `${pct}%`;
    if (this._loadingLabel) this._loadingLabel.textContent = label ?? `Loading… ${pct}%`;
  }

  hideLoadingScreen() {
    this._loadingScreen?.classList.add('fade-out');
    setTimeout(() => {
      if (this._loadingScreen) this._loadingScreen.style.display = 'none';
    }, 900);
    this._hud?.classList.remove('hidden');
    this.setIslandLabel('main');
  }

  // ─────────────────────────────────────────────────────────────────
  //  Modal manager
  // ─────────────────────────────────────────────────────────────────
  openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  closeAllModals() {
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
  }

  // ─────────────────────────────────────────────────────────────────
  //  Fountain overlay — tech stack icons
  // ─────────────────────────────────────────────────────────────────
  openFountainOverlay() {
    this.openModal('fountain-overlay');
  }

  _buildFountainIcons() {
    if (!this._iconGrid) return;
    this._iconGrid.innerHTML = TECH_STACK.map((t) => `
      <div class="tech-icon-card">
        <span class="tech-emoji">${t.emoji}</span>
        <span class="tech-name">${t.name}</span>
      </div>
    `).join('');
  }

  // ─────────────────────────────────────────────────────────────────
  //  Project modal
  // ─────────────────────────────────────────────────────────────────
  openProjectModal(id) {
    const p = PROJECTS[id] ?? PROJECTS[1];
    const el = document.getElementById('project-modal-content');
    if (el) {
      el.innerHTML = `
        <div class="project-modal-header">
          <h2>${p.title}</h2>
          <div class="project-tags">
            ${p.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
          </div>
        </div>
        <p class="project-description">${p.description}</p>
        <div class="project-links">
          <a href="${p.live}"   target="_blank" class="primary">Live Demo</a>
          <a href="${p.github}" target="_blank" class="secondary">GitHub →</a>
        </div>
      `;
    }
    this.openModal('modal-project');
  }

  // ─────────────────────────────────────────────────────────────────
  //  Experience modal
  // ─────────────────────────────────────────────────────────────────
  openExperienceModal(id) {
    const exp = EXPERIENCES[id] ?? EXPERIENCES[1];
    const el  = document.getElementById('experience-modal-content');
    if (el) {
      el.innerHTML = `
        <div class="experience-header">
          <h2>${exp.title}</h2>
          <div class="experience-period">${exp.period}</div>
        </div>
        <div class="experience-company">${exp.company}</div>
        <p class="experience-description">${exp.description}</p>
        <div class="experience-skills">
          ${exp.skills.map((s) => `<span>${s}</span>`).join('')}
        </div>
      `;
    }
    this.openModal('modal-experience');
  }

  // ─────────────────────────────────────────────────────────────────
  //  Achievement modal
  // ─────────────────────────────────────────────────────────────────
  openAchievementModal(id) {
    const a  = ACHIEVEMENTS[id] ?? ACHIEVEMENTS[1];
    const el = document.getElementById('achievement-modal-content');
    if (el) {
      el.innerHTML = `
        <h2>${a.title}</h2>
        <div class="achievement-date">${a.date}</div>
        <p>${a.desc}</p>
      `;
    }
    this.openModal('modal-achievement');
  }

  // ─────────────────────────────────────────────────────────────────
  //  Tooltip
  // ─────────────────────────────────────────────────────────────────
  showTooltip(label, worldPoint) {
    if (!this._tooltip || !label) return;
    this._tooltip.textContent = label;
    this._tooltip.classList.remove('hidden');
  }

  hideTooltip() {
    this._tooltip?.classList.add('hidden');
  }

  // Follow mouse for tooltip position
  _updateTooltipPosition(e) {
    if (this._tooltip && !this._tooltip.classList.contains('hidden')) {
      this._tooltip.style.left = `${e.clientX + 14}px`;
      this._tooltip.style.top  = `${e.clientY - 28}px`;
    }
  }

  // ─────────────────────────────────────────────────────────────────
  //  Transition wipe
  // ─────────────────────────────────────────────────────────────────
  startTransitionWipe(onMidpoint) {
    if (!this._wipe) { onMidpoint?.(); return; }
    this._wipe.classList.add('active');
    setTimeout(() => {
      onMidpoint?.();
    }, 420);
  }

  endTransitionWipe() {
    setTimeout(() => {
      this._wipe?.classList.remove('active');
    }, 300);
  }

  // ─────────────────────────────────────────────────────────────────
  //  HUD — back button + island label
  // ─────────────────────────────────────────────────────────────────
  showBackButton() {
    this._backBtn?.classList.remove('hidden');
  }

  hideBackButton() {
    this._backBtn?.classList.add('hidden');
  }

  setIslandLabel(key) {
    const cfg = ISLAND_CONFIG[key];
    if (!cfg || !this._islandLabel) return;
    this._islandLabel.textContent = cfg.label;
    this._islandLabel.classList.remove('hidden');
  }

  // ─────────────────────────────────────────────────────────────────
  //  Chat UI
  // ─────────────────────────────────────────────────────────────────
  async _sendChatMessage() {
    const text = this._chatInput?.value.trim();
    if (!text) return;

    this._chatInput.value = '';
    this._appendChatBubble(text, 'user');

    const loadingEl = this._appendChatBubble('Thinking…', 'loading');
    this._chatSend.disabled = true;

    this._chatHistory.push({ role: 'user', content: text });

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body   : JSON.stringify({
          model      : 'claude-sonnet-4-20250514',
          max_tokens : 1000,
          system     : CHAT_SYSTEM_PROMPT,
          messages   : this._chatHistory,
        }),
      });

      const data    = await response.json();
      const botText = data.content?.[0]?.text ?? "I'm having trouble responding right now. Please try again!";

      this._chatHistory.push({ role: 'assistant', content: botText });
      loadingEl.remove();
      this._appendChatBubble(botText, 'bot');

    } catch (err) {
      console.error('[UIController] Chat API error:', err);
      loadingEl.remove();
      this._appendChatBubble("Sorry, I can't connect right now. Try again later!", 'bot');
    } finally {
      this._chatSend.disabled = false;
      this._chatInput?.focus();
    }
  }

  _appendChatBubble(text, type) {
    if (!this._chatMessages) return null;
    const div = document.createElement('div');
    div.className = `chat-bubble ${type}`;
    div.textContent = text;
    this._chatMessages.appendChild(div);
    this._chatMessages.scrollTop = this._chatMessages.scrollHeight;
    return div;
  }

  // ─────────────────────────────────────────────────────────────────
  //  DOM event bindings
  // ─────────────────────────────────────────────────────────────────
  _bindEvents() {
    // Close buttons on all modals
    document.querySelectorAll('.modal-close').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modalId = btn.dataset.modal;
        if (modalId) this.closeModal(modalId);
      });
    });

    // Click outside modal panel to close
    document.querySelectorAll('.modal').forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeModal(modal.id);
      });
    });

    // Escape key
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeAllModals();
    });

    // Back button
    this._backBtn?.addEventListener('click', () => {
      this.closeAllModals();
      this.onBackClick?.();
    });

    // Chat send
    this._chatSend?.addEventListener('click', () => this._sendChatMessage());
    this._chatInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this._sendChatMessage();
      }
    });

    // Tooltip follows mouse
    window.addEventListener('mousemove', (e) => this._updateTooltipPosition(e));
  }
}
