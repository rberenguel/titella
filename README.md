# Titella

A browser extension for recording and playing back UI interactions. Useful for creating demos, testing workflows, or documenting user flows.

Very early demo recording (this is from the first version with no controls)

https://github.com/user-attachments/assets/60032f56-2450-4bde-9f96-d1bfa1e8552e

## Installation

1. Clone this repo
2. Open Chrome/Edge and go to `chrome://extensions`
3. Enable "Developer mode"
4. Click "Load unpacked" and select the `titella` directory

## Usage

### Recording

1. Click the extension icon to open the popup
2. Click "Record"
3. Interact with the page (clicks, typing, etc.)
4. Click "Stop" when done
5. The script appears in the textarea

### Playing

1. Paste or load a script into the textarea
2. Click "Play" to run it on the current page

### Script Syntax

Scripts are plain text with one command per line:

```
- move: selector                  # Move cursor to element
- click: selector                 # Click element
- type: selector "text"           # Type into element
- say: "message"                  # Show tooltip
- wait: 1000                      # Pause (milliseconds)
- hide                           # Hide tooltip
- hide-cursor                    # Hide cursor (temporarily)
- show-cursor                    # Show cursor (temporarily)
```

#### Configuration Commands

Set playback behavior directly in scripts:

```
- cursor: arrow red medium        # Set cursor shape, color, size
- cursor: hand blue large         # Available: arrow/hand/circle/invisible
- hide-cursor-global             # Hide cursor for entire playback
- show-cursor-global             # Show cursor for entire playback
- show-keystrokes: all           # Show all keypresses
- show-keystrokes: special       # Show only <ENTER>, <TAB>, etc.
- hide-keystrokes                # Disable keystroke visualization
- position-keystrokes: top-right # Position keystroke display
                                 # Presets: top-left, top-right, top-center,
                                 #          bottom-left, bottom-right, bottom-center
                                 # Or custom CSS: "top:10px;left:50px"
- typing-speed: 100              # Set typing delay: 100ms base, 40ms variance (default: 80ms ±40ms)
- typing-speed: 120 60           # Set typing delay: 120ms base, 60ms variance (normal distribution)
```

Put these at the start of your script to configure the demo.

#### Special Keys

Use angle brackets for special keys:

```
- type: input "hello<ENTER>"
- type: input "navigate<TAB>"
- type: input "esc<ESC>"
```

Supported: `<ENTER>`, `<TAB>`, `<ESC>`, `<BACKSPACE>`, `<ARROWUP>`, `<ARROWDOWN>`, `<ARROWLEFT>`, `<ARROWRIGHT>`

#### Delays

Add delays before specific keystrokes:

```
- type: input "wait<500ms><ENTER>"    # 500ms pause before ENTER
- type: input "slow<200ms>motion"     # 200ms pause before 'm'
```

#### Escape Sequences

To type literal angle brackets:

```
- type: input "html <<div>>"          # Types: html <div>
- type: input "code <<tag>>"          # Types: code <tag>
```

### Settings

Settings can be configured directly in scripts using the commands above (recommended), or via the popup UI:

- **Cursor Style**: Shape (arrow/hand/circle/invisible), color, and size
- **Hide Cursor Globally**: Keep cursor hidden throughout playback
- **Keystroke Visualization**: Display keypresses in bottom-right corner
  - **All Keys**: Show every character
  - **Special Keys Only**: Show only `<ENTER>`, `<TAB>`, etc.

Script commands override UI settings during playback.

### Selectors

The recorder tries to generate stable selectors in this order:

1. `#id`
2. `[data-testid="..."]`
3. `[name="..."]`
4. `.class-names`
5. `tagname`

You can edit selectors manually for better stability.

## File Format

Scripts can be saved as `.txt`, `.md`, or `.titella` files. They're just plain text.

## Examples

See `examples/` directory for sample scripts.

## Notes

- Scripts run in the context of the current page
- The cursor is a visual overlay, not an actual mouse pointer
- Recording captures timing automatically; playback adds natural-feeling delays
- Settings persist across popup sessions
