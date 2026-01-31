// Prevent re-injection
if (!window.TitellaPlayer) {
  
  // --- PLAYER ---
  class AutoDemo {
    constructor() {
      this.cursor = this._create('titella-cursor');
      this.box = this._create('titella-box');
      this._injectStyles();
      
      // EXPANDED KEY MAP
      this.keyMap = {
        '<ENTER>': { key: 'Enter', code: 13 },
        '<ESC>': { key: 'Escape', code: 27 },
        '<TAB>': { key: 'Tab', code: 9 },
        '<BACKSPACE>': { key: 'Backspace', code: 8 },
        '<ARROWUP>': { key: 'ArrowUp', code: 38 },
        '<ARROWDOWN>': { key: 'ArrowDown', code: 40 },
        '<ARROWLEFT>': { key: 'ArrowLeft', code: 37 },
        '<ARROWRIGHT>': { key: 'ArrowRight', code: 39 }
      };
    }

    _create(id) {
      if (document.getElementById(id)) return document.getElementById(id);
      const el = document.createElement('div');
      el.id = id;
      document.body.appendChild(el);
      return el;
    }

    _injectStyles() {
      if (document.getElementById('titella-style')) return;
      const css = `
        #titella-cursor { position: fixed; z-index: 2147483647; pointer-events: none; width: 0; height: 0;
          border-left: 12px solid transparent; border-right: 12px solid transparent; border-bottom: 24px solid #D94040;
          transform: rotate(-45deg); transition: top 0.6s cubic-bezier(0.2, 1, 0.3, 1), left 0.6s cubic-bezier(0.2, 1, 0.3, 1);
          filter: drop-shadow(0 4px 6px rgba(0,0,0,0.4)); top: 50%; left: 50%; }
        #titella-cursor.clicking { transform: rotate(-45deg) scale(0.85); transition: transform 0.1s; }
        #titella-box { position: fixed; z-index: 2147483647; pointer-events: none; background: #222; color: #fff;
          padding: 12px 16px; border-radius: 6px; font-family: sans-serif; font-size: 14px; opacity: 0;
          transition: opacity 0.3s; max-width: 280px; box-shadow: 0 8px 16px rgba(0,0,0,0.2); }
      `;
      const s = document.createElement('style');
      s.id = 'titella-style';
      s.innerHTML = css;
      document.head.appendChild(s);
    }

    sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

    async move(sel) {
      const el = document.querySelector(sel);
      if (!el) return null;
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      await this.sleep(400);
      const r = el.getBoundingClientRect();
      this.cursor.style.top = (r.top + r.height / 2) + 'px';
      this.cursor.style.left = (r.left + r.width / 2) + 'px';
      await this.sleep(600);
      return el;
    }

    async say(text) {
      const r = this.cursor.getBoundingClientRect();
      this.box.style.top = (r.top + 35) + 'px';
      this.box.style.left = (r.left + 25) + 'px';
      this.box.textContent = text;
      this.box.style.opacity = '1';
    }

    async click(sel) {
      const el = await this.move(sel);
      if (!el) return;
      this.cursor.classList.add('clicking');
      await this.sleep(100);
      el.click(); el.focus();
      this.cursor.classList.remove('clicking');
      await this.sleep(200);
    }

    async dispatchKey(el, char, special = null) {
      const key = special ? special.key : char;
      const code = special ? special.code : char.charCodeAt(0);
      
      const opts = { key, keyCode: code, which: code, bubbles: true, cancelable: true, view: window };
      
      // Full event chain for maximum compatibility
      el.dispatchEvent(new KeyboardEvent('keydown', opts));
      if (!special || special.key === 'Enter') {
         el.dispatchEvent(new KeyboardEvent('keypress', opts));
      }

      // Input event for characters
      if (!special && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
        el.value += char;
        el.dispatchEvent(new InputEvent('input', { bubbles: true, data: char }));
      } else if (!special) {
         el.textContent += char;
      }

      el.dispatchEvent(new KeyboardEvent('keyup', opts));
    }

    async type(sel, text) {
      const el = await this.move(sel);
      if (!el) return;
      el.focus();
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          // Only clear if we aren't continuing a sequence (heuristic)
          // For now, we always clear to ensure clean state, but you might want to remove this
          // if you plan to append text in multiple steps.
          el.value = ""; 
      }

      const tokens = text.match(/(<[^>]+>|.)/g) || [];
      for (const token of tokens) {
        if (token.startsWith('<') && token.endsWith('>')) {
          const map = this.keyMap[token.toUpperCase()];
          if (map) await this.dispatchKey(el, null, map);
        } else {
          await this.dispatchKey(el, token);
        }
        await this.sleep(50 + Math.random() * 80);
      }
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }

    async run(script) {
      const lines = script.split('\n').map(l => l.trim()).filter(l => l.startsWith('-'));
      for (const line of lines) {
        const match = line.match(/^-\s*(\w+)(?::\s*(.*))?$/);
        if (!match) continue;
        const [_, cmd, args] = match;
        
        try {
          if (cmd === 'move') await this.move(args);
          if (cmd === 'click') await this.click(args);
          if (cmd === 'say') await this.say(args);
          if (cmd === 'wait') await this.sleep(parseInt(args));
          if (cmd === 'hide') this.box.style.opacity = '0';
          if (cmd === 'type') {
             const idx = args.indexOf('"');
             const sel = args.substring(0, idx).trim();
             const txt = args.substring(idx + 1, args.lastIndexOf('"'));
             await this.type(sel, txt);
          }
        } catch (e) {
          console.error(`Titella Error on line: ${line}`, e);
        }
      }
      this.box.style.opacity = '0';
    }
  }

  // --- RECORDER ---
  class TitellaRecorder {
    constructor() {
      this.recording = false;
      this.lastTime = Date.now();
      this.typeTimer = null;
      this.currentInput = null;
      
      this.handlerClick = this.handleClick.bind(this);
      this.handlerKey = this.handleKey.bind(this);
      this.handlerInput = this.handleInput.bind(this);
    }

    start() {
      if (this.recording) return;
      this.recording = true;
      this.lastTime = Date.now();
      console.log('🔴 Titella Recorder Started');
      
      document.addEventListener('click', this.handlerClick, true);
      document.addEventListener('keydown', this.handlerKey, true);
      document.addEventListener('input', this.handlerInput, true);
    }

    stop() {
      this.recording = false;
      if (this.typeTimer) {
        clearTimeout(this.typeTimer);
        this.commitTyping();
      }
      document.removeEventListener('click', this.handlerClick, true);
      document.removeEventListener('keydown', this.handlerKey, true);
      document.removeEventListener('input', this.handlerInput, true);
      console.log('⏹ Titella Recorder Stopped');
    }

    getSelector(el) {
      if (el.id) return `#${el.id}`;
      if (el.dataset.testid) return `[data-testid="${el.dataset.testid}"]`;
      if (el.getAttribute('name')) return `[name="${el.getAttribute('name')}"]`;
      if (el.className && typeof el.className === 'string') {
        const classes = el.className.split(' ').filter(c => c.trim() && !c.includes('active') && !c.includes('focus'));
        if (classes.length > 0) return `.${classes.join('.')}`;
      }
      return el.tagName.toLowerCase();
    }

    sendStep(line) {
      const now = Date.now();
      const wait = Math.max(100, now - this.lastTime);
      this.lastTime = now;
      chrome.runtime.sendMessage({ action: 'record:step', line: `- wait: ${wait}` });
      chrome.runtime.sendMessage({ action: 'record:step', line: line });
    }

    handleClick(e) {
      if (e.target.id === 'titella-box' || e.target.id === 'titella-cursor') return;
      if (this.typeTimer) { clearTimeout(this.typeTimer); this.commitTyping(); }
      const sel = this.getSelector(e.target);
      this.sendStep(`- click: ${sel}`);
    }

    handleInput(e) {
      this.currentInput = e.target;
      clearTimeout(this.typeTimer);
      this.typeTimer = setTimeout(() => this.commitTyping(), 800);
    }

    handleKey(e) {
      // Map of keys we want to capture explicitly
      const specialKeys = {
        'Enter': '<ENTER>',
        'Tab': '<TAB>',
        'Escape': '<ESC>',
        'ArrowUp': '<ARROWUP>',
        'ArrowDown': '<ARROWDOWN>'
      };

      if (specialKeys[e.key]) {
        const token = specialKeys[e.key];
        
        // 1. If we were typing, append this key to the current string and commit immediately
        if (this.typeTimer && this.currentInput) {
          clearTimeout(this.typeTimer);
          this.commitTyping(token); 
        } 
        // 2. If NOT typing, but we pressed a key (e.g. History Up, or Tab navigation)
        else {
          const target = this.currentInput || document.activeElement;
          // Ignore general body presses unless relevant
          if (target && target !== document.body && target !== document.documentElement) {
             const sel = this.getSelector(target);
             // We send it as a "type" command with just that key
             this.sendStep(`- type: ${sel} "${token}"`);
          }
        }
      }
    }

    commitTyping(suffix = '') {
      if (!this.currentInput) return;
      const val = this.currentInput.value;
      const sel = this.getSelector(this.currentInput);
      
      // If we have a suffix (like <ENTER>), we assume the value captures the text *before* the key 
      // was fully processed by the browser in some cases, or we just trust the current value.
      // NOTE: We don't want to double-type. If the recorder logic is:
      // "Hello" -> wait -> "Hello" (committed).
      // If we use suffix, we are doing "Hello<ENTER>".
      
      this.sendStep(`- type: ${sel} "${val}${suffix}"`);
      
      this.currentInput = null;
      this.typeTimer = null;
    }
  }

  // --- INITIALIZATION & STATE MANAGEMENT ---
  window.TitellaPlayer = new AutoDemo();
  window.TitellaRecorder = new TitellaRecorder();

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === 'run') window.TitellaPlayer.run(msg.script);
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.recording) {
      if (changes.recording.newValue === true) window.TitellaRecorder.start();
      else window.TitellaRecorder.stop();
    }
  });

  chrome.storage.local.get('recording', (data) => {
    if (data.recording) window.TitellaRecorder.start();
  });
}