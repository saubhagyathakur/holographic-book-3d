import './index.css';
import { createHudScene, HUD_THEMES } from './scene/createHudScene.js';

const config = {
  speed: 1.0,
  bloomStrength: 0.45,
  paused: false,
  theme: 'cyberBlue',
};

const app = document.querySelector('#app');

const themeButtonsHtml = Object.entries(HUD_THEMES)
  .map(
    ([key, meta]) => `
      <button
        type="button"
        class="hud-swatch ${config.theme === key ? 'hud-swatch--active' : ''}"
        data-theme="${key}"
      >
        ${meta.label.split('/')[0]}
      </button>
    `
  )
  .join('');

app.innerHTML = `
  <main class="hud-root">
    <div id="hud-canvas" class="hud-canvas-container"></div>

    <div class="hud-controls-wrap">
      <button type="button" id="hud-toggle-btn" class="hud-toggle-btn">
        Controls
      </button>

      <div id="hud-panel" class="hud-panel" style="display: none;">
        <div class="hud-panel-row">
          <div class="hud-panel-label">
            <span>Motion Speed</span>
            <span id="val-speed" class="hud-panel-value">${config.speed.toFixed(1)}x</span>
          </div>
          <input
            id="input-speed"
            type="range"
            min="0"
            max="3"
            step="0.1"
            value="${config.speed}"
            class="hud-slider"
          />
        </div>

        <div class="hud-panel-row">
          <div class="hud-panel-label">
            <span>Bloom Glow</span>
            <span id="val-bloom" class="hud-panel-value">${config.bloomStrength.toFixed(2)}</span>
          </div>
          <input
            id="input-bloom"
            type="range"
            min="0.2"
            max="2.2"
            step="0.05"
            value="${config.bloomStrength}"
            class="hud-slider"
          />
        </div>

        <div class="hud-panel-row">
          <div class="hud-panel-label">
            <span>Spectrum</span>
          </div>
          <div class="hud-palette-row">
            ${themeButtonsHtml}
          </div>
        </div>

        <div class="hud-btn-group">
          <button type="button" id="btn-pause" class="hud-action-btn">
            Pause
          </button>
          <button type="button" id="btn-reset" class="hud-action-btn">
            Reset View
          </button>
          <button type="button" id="btn-pulse" class="hud-action-btn hud-action-btn--accent">
            Trigger Pulse
          </button>
        </div>
      </div>
    </div>

    <footer class="hud-hint">
      Drag to orbit · Scroll to zoom · Click globe to pulse
    </footer>
  </main>
`;

const canvasContainer = document.querySelector('#hud-canvas');
const sceneApi = createHudScene(canvasContainer, config);

// Toggle control panel (collapsed by default so only the book stands out)
let panelOpen = false;
const toggleBtn = document.querySelector('#hud-toggle-btn');
const panelEl = document.querySelector('#hud-panel');
toggleBtn.addEventListener('click', () => {
  panelOpen = !panelOpen;
  panelEl.style.display = panelOpen ? 'flex' : 'none';
  toggleBtn.textContent = panelOpen ? 'Hide Controls' : 'Controls';
});

// Sliders
const inputSpeed = document.querySelector('#input-speed');
const valSpeed = document.querySelector('#val-speed');
inputSpeed.addEventListener('input', (e) => {
  config.speed = parseFloat(e.target.value);
  valSpeed.textContent = `${config.speed.toFixed(1)}x`;
  sceneApi.updateConfig({ speed: config.speed });
});

const inputBloom = document.querySelector('#input-bloom');
const valBloom = document.querySelector('#val-bloom');
inputBloom.addEventListener('input', (e) => {
  config.bloomStrength = parseFloat(e.target.value);
  valBloom.textContent = config.bloomStrength.toFixed(2);
  sceneApi.updateConfig({ bloomStrength: config.bloomStrength });
});

// Theme swatches
const swatchBtns = document.querySelectorAll('.hud-swatch');
swatchBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const nextTheme = btn.dataset.theme;
    config.theme = nextTheme;
    swatchBtns.forEach((b) =>
      b.classList.toggle('hud-swatch--active', b.dataset.theme === nextTheme)
    );
    sceneApi.updateConfig({ theme: nextTheme });
  });
});

// Action buttons
const btnPause = document.querySelector('#btn-pause');
btnPause.addEventListener('click', () => {
  config.paused = !config.paused;
  btnPause.textContent = config.paused ? 'Resume' : 'Pause';
  sceneApi.updateConfig({ paused: config.paused });
});

document.querySelector('#btn-reset').addEventListener('click', () => {
  sceneApi.resetCamera();
});

document.querySelector('#btn-pulse').addEventListener('click', () => {
  sceneApi.triggerPulse();
});

window.addEventListener('beforeunload', () => {
  sceneApi.dispose();
});
