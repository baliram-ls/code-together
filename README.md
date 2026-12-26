# code/together

A real-time collaborative code editor. Open a room, share the link, and edit the same code together with live cursors and an online list.

**Live demo:** https://code-together-g1ix.onrender.com

> Hosted on Render's free plan. If nobody has visited for a while it sleeps, so the first load can take about 50 seconds.

## Features

- Rooms: every room has its own URL (`/?room=name`), and **New room** / **Copy invite** make sharing a link one click
- Real-time editing with [Yjs](https://github.com/yjs/yjs), so simultaneous edits merge instead of overwriting each other
- Monaco editor (the editor behind VS Code) with a custom dark theme
- Language selector (JavaScript, Python, Java, C++ and more) that stays in sync for everyone in the room
- Live cursors with name labels
- Online users list per room
- Late joiners receive the current document straight away

## Tech stack

| Part | Tool |
| --- | --- |
| Server | Node.js, Express |
| Real-time transport | Socket.IO (rooms) |
| Conflict-free syncing | Yjs (CRDT) |
| Editor | Monaco Editor |
| Front end | HTML, CSS, JavaScript |
| Hosting | Render |

## How it works

1. The browser joins a Socket.IO room taken from the URL.
2. Typing produces small Yjs updates, not the whole text.
3. The server applies each update to that room's `Y.Doc` and forwards it to everyone else in the room.
4. Each client applies incoming updates to its own editor.

## Run it locally

Requires [Node.js](https://nodejs.org/).

```bash
git clone https://github.com/baliram-ls/code-together.git
cd code-together
npm install
node server.js
```

Open http://localhost:3000, click **New room**, then open the invite link in a second tab.

## Known limitations

- Rooms live in server memory, so they are lost when the server restarts or sleeps
- No login: anyone with a room link can edit
- The language menu changes syntax highlighting only. Code is not executed

## Roadmap

- [ ] Save rooms in a database
- [ ] Run code safely in a sandbox
- [ ] Login and private rooms
- [ ] Landing page

## Author

Built by [Baliram Suryawanshi](https://github.com/baliram-ls) as a learning project.
