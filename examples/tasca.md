# Tasca Demo

- typing-speed: 100 50
- hide-cursor-global
- show-keystrokes: all
- position-keystrokes: left:50%;bottom:3em;
- click: #cmd-input
- type: #cmd-input "add This is a task<1000ms><ENTER>"
- wait: 1500
- type: #cmd-input "a This is a task with a project p:project<1000ms><ENTER>"
- wait: 1500
- type: #cmd-input "a Projects have autocomplete p:p<1000ms><TAB><1500ms><ENTER>"
