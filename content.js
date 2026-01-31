// Prevent re-injection
if (!window.TitellaPlayer) {
  // --- PLAYER ---
  class AutoDemo {
    constructor() {
      this.cursor = this._create("titella-cursor");
      this.box = this._create("titella-box");
      this.keystrokeBox = this._create("titella-keystroke-box");
      this._injectStyles();

      // Load settings
      this.settings = {
        cursorStyle: { shape: "arrow", color: "red", size: "medium" },
        keystrokeVisualization: { enabled: false, mode: "all" },
        hideCursorGlobal: false,
        typingSpeed: 80, // Base delay in ms
        typingVariance: 40, // Variance in ms (±1 sigma)
      };
      chrome.storage.local.get(
        ["cursorStyle", "keystrokeVisualization", "hideCursorGlobal"],
        (data) => {
          if (data.cursorStyle) this.settings.cursorStyle = data.cursorStyle;
          if (data.keystrokeVisualization)
            this.settings.keystrokeVisualization = data.keystrokeVisualization;
          if (data.hideCursorGlobal !== undefined)
            this.settings.hideCursorGlobal = data.hideCursorGlobal;
          this._applyCursorStyle(this.settings.cursorStyle);
          if (this.settings.hideCursorGlobal) {
            this.cursor.style.display = "none";
            this.cursorVisible = false;
          }
        },
      );

      // Listen for settings changes
      chrome.storage.onChanged.addListener((changes) => {
        if (changes.cursorStyle) {
          this.settings.cursorStyle = changes.cursorStyle.newValue;
          this._applyCursorStyle(this.settings.cursorStyle);
        }
        if (changes.keystrokeVisualization) {
          this.settings.keystrokeVisualization =
            changes.keystrokeVisualization.newValue;
        }
        if (changes.hideCursorGlobal) {
          this.settings.hideCursorGlobal = changes.hideCursorGlobal.newValue;
          if (this.settings.hideCursorGlobal) {
            this.cursor.style.display = "none";
            this.cursorVisible = false;
          } else if (this.cursorVisible) {
            this.cursor.style.display = "block";
          }
        }
      });

      this.cursorVisible = true;
      this.keystrokeTimer = null;

      // EXPANDED KEY MAP
      this.keyMap = {
        "<ENTER>": { key: "Enter", code: 13 },
        "<ESC>": { key: "Escape", code: 27 },
        "<TAB>": { key: "Tab", code: 9 },
        "<BACKSPACE>": { key: "Backspace", code: 8 },
        "<ARROWUP>": { key: "ArrowUp", code: 38 },
        "<ARROWDOWN>": { key: "ArrowDown", code: 40 },
        "<ARROWLEFT>": { key: "ArrowLeft", code: 37 },
        "<ARROWRIGHT>": { key: "ArrowRight", code: 39 },
      };
    }

    _create(id) {
      if (document.getElementById(id)) return document.getElementById(id);
      const el = document.createElement("div");
      el.id = id;
      document.body.appendChild(el);
      return el;
    }

    _injectStyles() {
      if (document.getElementById("titella-style")) return;
      const css = `
        :root {
          --cursor-color-red: #D94040;
          --cursor-color-blue: #4080D9;
          --cursor-color-green: #40D980;
          --cursor-color-black: #000000;
        }

        #titella-cursor {
          position: fixed;
          z-index: 2147483647;
          pointer-events: none;
          transition: top 0.6s cubic-bezier(0.2, 1, 0.3, 1), left 0.6s cubic-bezier(0.2, 1, 0.3, 1);
          filter: drop-shadow(0 4px 6px rgba(0,0,0,0.4));
          top: 50%;
          left: 50%;
        }

        /* Shape variants */
        #titella-cursor.shape-arrow {
          width: 0;
          height: 0;
          border-left: 12px solid transparent;
          border-right: 12px solid transparent;
          border-bottom: 24px solid var(--cursor-color, var(--cursor-color-red));
          transform: rotate(-45deg);
        }
        #titella-cursor.shape-arrow.clicking {
          transform: rotate(-45deg) scale(0.85);
          transition: transform 0.1s;
        }

        #titella-cursor.shape-hand {
          font-size: 32px;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        #titella-cursor.shape-hand::before {
          content: '☝️';
        }

        #titella-cursor.shape-circle {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: var(--cursor-color, var(--cursor-color-red));
          border: 3px solid rgba(255, 255, 255, 0.8);
        }
        #titella-cursor.shape-circle.clicking {
          transform: scale(0.85);
          transition: transform 0.1s;
        }

        #titella-cursor.shape-invisible {
          display: none;
        }

        /* Size variants */
        #titella-cursor.size-small { transform: scale(0.7); }
        #titella-cursor.size-small.shape-arrow { transform: rotate(-45deg) scale(0.7); }
        #titella-cursor.size-small.shape-arrow.clicking { transform: rotate(-45deg) scale(0.6); }
        #titella-cursor.size-medium { transform: scale(1); }
        #titella-cursor.size-medium.shape-arrow { transform: rotate(-45deg) scale(1); }
        #titella-cursor.size-medium.shape-arrow.clicking { transform: rotate(-45deg) scale(0.85); }
        #titella-cursor.size-large { transform: scale(1.3); }
        #titella-cursor.size-large.shape-arrow { transform: rotate(-45deg) scale(1.3); }
        #titella-cursor.size-large.shape-arrow.clicking { transform: rotate(-45deg) scale(1.1); }

        #titella-box {
          position: fixed;
          z-index: 2147483647;
          pointer-events: none;
          background: #222;
          color: #fff;
          padding: 12px 16px;
          border-radius: 6px;
          font-family: sans-serif;
          font-size: 14px;
          opacity: 0;
          transition: opacity 0.3s;
          max-width: 280px;
          box-shadow: 0 8px 16px rgba(0,0,0,0.2);
        }

        #titella-keystroke-box {
          position: fixed;
          bottom: 20px;
          right: 20px;
          z-index: 2147483647;
          pointer-events: none;
          background: rgba(0, 0, 0, 0.85);
          color: #fff;
          padding: 16px 20px;
          border-radius: 8px;
          font-family: monospace;
          font-size: 18px;
          font-weight: bold;
          width: 0;
          min-width: 100px;
          text-align: center;
          opacity: 0;
          transition: opacity 0.2s;
        }
        #titella-keystroke-box.active {
          opacity: 1;
        }
      `;
      const s = document.createElement("style");
      s.id = "titella-style";
      s.innerHTML = css;
      document.head.appendChild(s);
    }

    _applyCursorStyle(style) {
      const { shape, color, size } = style;
      this.cursor.className = "";
      this.cursor.classList.add(`shape-${shape}`, `size-${size}`);
      this.cursor.style.setProperty(
        "--cursor-color",
        `var(--cursor-color-${color})`,
      );
    }

    _showKeystroke(key) {
      if (!this.settings.keystrokeVisualization.enabled) return;

      const mode = this.settings.keystrokeVisualization.mode;
      const isSpecial = this.keyMap[key.toUpperCase()];

      if (mode === "special" && !isSpecial) return;

      this.keystrokeBox.textContent = key;
      this.keystrokeBox.classList.add("active");

      // Clear any existing timer
      if (this.keystrokeTimer) clearTimeout(this.keystrokeTimer);

      // Hide after 800ms (non-blocking)
      this.keystrokeTimer = setTimeout(() => {
        this.keystrokeBox.classList.remove("active");
      }, 800);
    }

    sleep(ms) {
      return new Promise((r) => setTimeout(r, ms));
    }

    _getTypingDelay() {
      // Generate random delay with normal distribution (Box-Muller transform)
      const base = this.settings.typingSpeed;
      const variance = this.settings.typingVariance;

      // Box-Muller transform for normal distribution
      const u1 = Math.random();
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);

      // z is standard normal (mean=0, sigma=1), scale to our variance
      const delay = base + z * variance;

      // Ensure minimum 10ms delay
      return Math.max(10, delay);
    }

    async move(sel) {
      const el = document.querySelector(sel);
      if (!el) return null;
      el.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "center",
      });
      await this.sleep(400);
      const r = el.getBoundingClientRect();
      this.cursor.style.top = r.top + r.height / 2 + "px";
      this.cursor.style.left = r.left + r.width / 2 + "px";
      await this.sleep(600);
      return el;
    }

    async say(text) {
      const r = this.cursor.getBoundingClientRect();
      this.box.style.top = r.top + 35 + "px";
      this.box.style.left = r.left + 25 + "px";
      this.box.textContent = text;
      this.box.style.opacity = "1";
    }

    async click(sel) {
      const el = await this.move(sel);
      if (!el) return;
      this.cursor.classList.add("clicking");
      await this.sleep(100);
      el.click();
      el.focus();
      this.cursor.classList.remove("clicking");
      await this.sleep(200);
    }

    async dispatchKey(el, char, special = null, displayKey = null) {
      const key = special ? special.key : char;
      const code = special ? special.code : char.charCodeAt(0);

      // Show keystroke visualization (non-blocking)
      if (displayKey) {
        this._showKeystroke(displayKey);
      } else if (special) {
        this._showKeystroke(key);
      } else {
        this._showKeystroke(char);
      }

      const opts = {
        key,
        keyCode: code,
        which: code,
        bubbles: true,
        cancelable: true,
        view: window,
      };

      // Full event chain for maximum compatibility
      el.dispatchEvent(new KeyboardEvent("keydown", opts));
      if (!special || special.key === "Enter") {
        el.dispatchEvent(new KeyboardEvent("keypress", opts));
      }

      // Input event for characters
      if (!special && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
        el.value += char;
        el.dispatchEvent(
          new InputEvent("input", { bubbles: true, data: char }),
        );
      } else if (!special) {
        el.textContent += char;
      }

      el.dispatchEvent(new KeyboardEvent("keyup", opts));
    }

    async type(sel, text) {
      const el = await this.move(sel);
      if (!el) return;
      el.focus();
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        el.value = "";
      }

      const tokens = text.match(/<<|>>|<\d+ms>|<[A-Z]+>|./gi) || [];
      let nextKeyDelay = 0;

      for (const token of tokens) {
        // Delay syntax
        if (/^<\d+ms>$/i.test(token)) {
          nextKeyDelay = parseInt(token.match(/\d+/)[0]);
          continue;
        }

        // Apply delay BEFORE this keystroke
        const delay = nextKeyDelay > 0 ? nextKeyDelay : this._getTypingDelay();
        await this.sleep(delay);
        nextKeyDelay = 0;

        // Now dispatch the key
        // Escape sequences
        if (token === "<<") {
          await this.dispatchKey(el, "<", null, "<<");
        } else if (token === ">>") {
          await this.dispatchKey(el, ">", null, ">>");
        }
        // Special keys
        else if (token.startsWith("<") && token.endsWith(">")) {
          const map = this.keyMap[token.toUpperCase()];
          if (map) {
            await this.dispatchKey(el, null, map, token.toUpperCase());
          }
        }
        // Regular chars
        else {
          await this.dispatchKey(el, token);
        }
      }

      el.dispatchEvent(new Event("change", { bubbles: true }));
    }

    async run(script) {
      const lines = script
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.startsWith("-"));
      for (const line of lines) {
        const match = line.match(/^-\s*([\w-]+)(?::\s*(.*))?$/);
        if (!match) continue;
        const [_, cmd, args] = match;

        try {
          if (cmd === "move") await this.move(args);
          if (cmd === "click") await this.click(args);
          if (cmd === "say") await this.say(args);
          if (cmd === "wait") await this.sleep(parseInt(args));
          if (cmd === "hide") this.box.style.opacity = "0";
          if (cmd === "hide-cursor") {
            this.cursor.style.display = "none";
            this.cursorVisible = false;
          }
          if (cmd === "show-cursor") {
            if (!this.settings.hideCursorGlobal) {
              this.cursor.style.display = "block";
              this.cursorVisible = true;
            }
          }
          if (cmd === "cursor") {
            const parts = args.split(/\s+/);
            if (parts[0]) this.settings.cursorStyle.shape = parts[0];
            if (parts[1]) this.settings.cursorStyle.color = parts[1];
            if (parts[2]) this.settings.cursorStyle.size = parts[2];
            this._applyCursorStyle(this.settings.cursorStyle);
          }
          if (cmd === "hide-cursor-global") {
            this.settings.hideCursorGlobal = true;
            this.cursor.style.display = "none";
            this.cursorVisible = false;
          }
          if (cmd === "show-cursor-global") {
            this.settings.hideCursorGlobal = false;
            this.cursor.style.display = "block";
            this.cursorVisible = true;
          }
          if (cmd === "show-keystrokes") {
            this.settings.keystrokeVisualization.enabled = true;
            this.settings.keystrokeVisualization.mode = args || "all";
          }
          if (cmd === "hide-keystrokes") {
            this.settings.keystrokeVisualization.enabled = false;
          }
          if (cmd === "position-keystrokes") {
            // Preset positions or custom CSS
            const presets = {
              "top-left": "top: 20px; left: 20px; right: auto; bottom: auto;",
              "top-right": "top: 20px; right: 20px; left: auto; bottom: auto;",
              "bottom-left":
                "bottom: 20px; left: 20px; right: auto; top: auto;",
              "bottom-right":
                "bottom: 20px; right: 20px; left: auto; top: auto;",
              "top-center":
                "top: 20px; left: 50%; right: auto; bottom: auto; transform: translateX(-50%);",
              "bottom-center":
                "bottom: 20px; left: 50%; right: auto; top: auto; transform: translateX(-50%);",
            };

            if (presets[args]) {
              this.keystrokeBox.style.cssText = presets[args];
            } else {
              // Custom CSS (e.g., "top:10px;right:50px")
              this.keystrokeBox.style.cssText = args;
            }
          }
          if (cmd === "typing-speed") {
            const parts = args.split(/\s+/);
            this.settings.typingSpeed = parseInt(parts[0]) || 80;
            if (parts[1]) this.settings.typingVariance = parseInt(parts[1]);
          }
          if (cmd === "type") {
            const idx = args.indexOf('"');
            const sel = args.substring(0, idx).trim();
            const txt = args.substring(idx + 1, args.lastIndexOf('"'));
            await this.type(sel, txt);
          }
        } catch (e) {
          console.error(`Titella Error on line: ${line}`, e);
        }
      }
      this.box.style.opacity = "0";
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
      console.log("🔴 Titella Recorder Started");

      document.addEventListener("click", this.handlerClick, true);
      document.addEventListener("keydown", this.handlerKey, true);
      document.addEventListener("input", this.handlerInput, true);
    }

    stop() {
      this.recording = false;
      if (this.typeTimer) {
        clearTimeout(this.typeTimer);
        this.commitTyping();
      }
      document.removeEventListener("click", this.handlerClick, true);
      document.removeEventListener("keydown", this.handlerKey, true);
      document.removeEventListener("input", this.handlerInput, true);
      console.log("⏹ Titella Recorder Stopped");
    }

    getSelector(el) {
      if (el.id) return `#${el.id}`;
      if (el.dataset.testid) return `[data-testid="${el.dataset.testid}"]`;
      if (el.getAttribute("name")) return `[name="${el.getAttribute("name")}"]`;
      if (el.className && typeof el.className === "string") {
        const classes = el.className
          .split(" ")
          .filter(
            (c) => c.trim() && !c.includes("active") && !c.includes("focus"),
          );
        if (classes.length > 0) return `.${classes.join(".")}`;
      }
      return el.tagName.toLowerCase();
    }

    sendStep(line) {
      const now = Date.now();
      const wait = Math.max(100, now - this.lastTime);
      this.lastTime = now;
      chrome.runtime.sendMessage({
        action: "record:step",
        line: `- wait: ${wait}`,
      });
      chrome.runtime.sendMessage({ action: "record:step", line: line });
    }

    handleClick(e) {
      if (e.target.id === "titella-box" || e.target.id === "titella-cursor")
        return;
      if (this.typeTimer) {
        clearTimeout(this.typeTimer);
        this.commitTyping();
      }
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
        Enter: "<ENTER>",
        Tab: "<TAB>",
        Escape: "<ESC>",
        ArrowUp: "<ARROWUP>",
        ArrowDown: "<ARROWDOWN>",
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
          if (
            target &&
            target !== document.body &&
            target !== document.documentElement
          ) {
            const sel = this.getSelector(target);
            // We send it as a "type" command with just that key
            this.sendStep(`- type: ${sel} "${token}"`);
          }
        }
      }
    }

    commitTyping(suffix = "") {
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
    if (msg.action === "run") window.TitellaPlayer.run(msg.script);
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.recording) {
      if (changes.recording.newValue === true) window.TitellaRecorder.start();
      else window.TitellaRecorder.stop();
    }
  });

  chrome.storage.local.get("recording", (data) => {
    if (data.recording) window.TitellaRecorder.start();
  });
}
