const { execSync } = require("child_process");

let controller = null;
let pollInterval = null;
let preferencePort = null;
let pollIntervalMs = 3000;

// --- AppleScript helpers ---

function sendKeystrokeToChromeRaw(applescript) {
  try {
    execSync(`osascript -e '${applescript.replace(/'/g, "'\\''")}'`, {
      timeout: 5000,
    });
  } catch (e) {
    // Chrome may not be running
  }
}

function sendKeystroke(key, modifiers) {
  let modStr = "";
  if (modifiers) {
    modStr = modifiers.includes(",")
      ? ` using {${modifiers}}`
      : ` using ${modifiers}`;
  }
  let script = `tell application "Google Chrome" to activate
delay 0.1
tell application "System Events" to keystroke "${key}"${modStr}`;
  sendKeystrokeToChromeRaw(script);
}

function sendKeyCode(keyCode, modifiers) {
  let modStr = "";
  if (modifiers) {
    modStr = modifiers.includes(",")
      ? ` using {${modifiers}}`
      : ` using ${modifiers}`;
  }
  let script = `tell application "Google Chrome" to activate
delay 0.1
tell application "System Events" to key code ${keyCode}${modStr}`;
  sendKeystrokeToChromeRaw(script);
}

function getActiveTabInfo() {
  try {
    let result = execSync(
      `osascript -l JavaScript -e '
      const chrome = Application("Google Chrome");
      const tab = chrome.windows[0].activeTab;
      JSON.stringify({url: tab.url(), title: tab.title()});
    '`,
      { timeout: 5000 },
    )
      .toString()
      .trim();
    return JSON.parse(result);
  } catch (e) {
    return { url: "", title: "" };
  }
}

function isChromeRunning() {
  try {
    let result = execSync(
      `osascript -e 'tell application "System Events" to (name of processes) contains "Google Chrome"'`,
      { timeout: 5000 },
    )
      .toString()
      .trim();
    return result === "true";
  } catch (e) {
    return false;
  }
}

function getYouTubeInfo() {
  try {
    let result = execSync(
      `osascript -l JavaScript -e '
      const chrome = Application("Google Chrome");
      const tab = chrome.windows[0].activeTab;
      const url = tab.url();
      if (!url.includes("youtube.com/watch")) {
        JSON.stringify({playing: false, title: "", channel: "", progress: 0, duration: 0});
      } else {
        const info = chrome.windows[0].activeTab.execute({javascript:
          "JSON.stringify({playing:!document.querySelector(\\"video\\").paused,title:document.title.replace(\\" - YouTube\\",\\"\\"),progress:Math.floor(document.querySelector(\\"video\\").currentTime),duration:Math.floor(document.querySelector(\\"video\\").duration)})"
        });
        info;
      }
    '`,
      { timeout: 5000 },
    )
      .toString()
      .trim();
    return JSON.parse(result);
  } catch (e) {
    return { playing: false, title: "", channel: "", progress: 0, duration: 0 };
  }
}

// --- Chrome commands ---

function handleChromeCommand(action) {
  switch (action) {
    case "reload":
      sendKeystroke("r", "command down");
      break;
    case "new-tab":
      sendKeystroke("t", "command down");
      break;
    case "close-tab":
      sendKeystroke("w", "command down");
      break;
    case "next-tab":
      sendKeyCode(48, "control down");
      break;
    case "prev-tab":
      sendKeyCode(48, "control down, shift down");
      break;
    case "back":
      sendKeystroke("[", "command down");
      break;
    case "forward":
      sendKeystroke("]", "command down");
      break;
    case "find":
      sendKeystroke("f", "command down");
      break;
    case "fullscreen":
      sendKeystroke("f", "command down, shift down");
      break;
    case "devtools":
      sendKeystroke("i", "command down, option down");
      break;
  }
}

// --- YouTube commands ---

function handleYouTubeCommand(action) {
  switch (action) {
    case "toggle":
      sendKeystroke("k");
      break;
    case "play": {
      const info = getYouTubeInfo();
      if (!info.playing) sendKeystroke("k");
      break;
    }
    case "pause": {
      const info = getYouTubeInfo();
      if (info.playing) sendKeystroke("k");
      break;
    }
    case "next":
      sendKeystroke("N", "shift down");
      break;
    case "previous":
      sendKeystroke("P", "shift down");
      break;
    case "mute":
      sendKeystroke("m");
      break;
    case "volume-up":
      sendKeyCode(126);
      break;
    case "volume-down":
      sendKeyCode(125);
      break;
    case "seek-forward":
      sendKeystroke("l");
      break;
    case "seek-back":
      sendKeystroke("j");
      break;
    case "fullscreen":
      sendKeystroke("f");
      break;
    case "speed-up":
      sendKeystroke(">", "shift down");
      break;
    case "speed-down":
      sendKeystroke("<", "shift down");
      break;
    case "captions":
      sendKeystroke("c");
      break;
    case "theater":
      sendKeystroke("t");
      break;
  }
}

// --- Polling ---

function startPolling() {
  stopPolling();
  pollInterval = setInterval(() => {
    if (!controller) return;
    try {
      if (!isChromeRunning()) {
        sendStatusToPreference({
          chromeRunning: false,
          url: "",
          title: "",
          youtubeInfo: null,
        });
        return;
      }
      const tabInfo = getActiveTabInfo();
      let youtubeInfo = null;
      if (tabInfo.url && tabInfo.url.includes("youtube.com/watch")) {
        youtubeInfo = getYouTubeInfo();
      }
      sendStatusToPreference({
        chromeRunning: true,
        url: tabInfo.url,
        title: tabInfo.title,
        youtubeInfo: youtubeInfo,
      });
      if (youtubeInfo) {
        const safeTitle = (youtubeInfo.title || "").replace(/'/g, "\\'");
        controller.sendMessageToEditor(
          {
            type: "execute-lua-script",
            script: `youtube_callback('${safeTitle}',${youtubeInfo.progress},${youtubeInfo.duration},${youtubeInfo.playing})`,
          },
          true,
        );
      }
    } catch (e) {
      // ignore polling errors
    }
  }, pollIntervalMs);
}

function stopPolling() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
}

function sendStatusToPreference(status) {
  if (preferencePort) {
    try {
      preferencePort.postMessage({ type: "status", ...status });
    } catch (e) {
      // port may have closed
    }
  }
}

// --- SVG icons ---

const chromeIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#4285F4"/><circle cx="12" cy="12" r="4" fill="white"/></svg>`;

const youtubeIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="#FF0000"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>`;

// --- Package API ---

function loadPackage(gridController, persistedData) {
  controller = gridController;

  controller.registerActionType({
    name: "Chrome Action",
    short: "xcra",
    category: "chrome",
    color: "#4285F4",
    icon: chromeIconSvg,
    blockTitle: "Chrome Action",
    defaultLua: `gps("package-chrome-youtube", "chrome", "reload")`,
  });

  controller.registerActionType({
    name: "YouTube Action",
    short: "xyta",
    category: "chrome",
    color: "#FF0000",
    icon: youtubeIconSvg,
    blockTitle: "YouTube Action",
    defaultLua: `gps("package-chrome-youtube", "youtube", "toggle")`,
  });

  startPolling();
}

function unloadPackage() {
  stopPolling();
  controller = null;
  preferencePort = null;
}

function addMessagePort(port, senderId) {
  preferencePort = port;
  port.on("message", (msg) => {
    if (msg.type === "set-poll-interval" && msg.value) {
      pollIntervalMs = Math.max(1000, Number(msg.value));
      startPolling();
    }
    if (msg.type === "request-status") {
      // Trigger an immediate status update
      try {
        if (!isChromeRunning()) {
          sendStatusToPreference({
            chromeRunning: false,
            url: "",
            title: "",
            youtubeInfo: null,
          });
        } else {
          const tabInfo = getActiveTabInfo();
          let youtubeInfo = null;
          if (tabInfo.url && tabInfo.url.includes("youtube.com/watch")) {
            youtubeInfo = getYouTubeInfo();
          }
          sendStatusToPreference({
            chromeRunning: true,
            url: tabInfo.url,
            title: tabInfo.title,
            youtubeInfo: youtubeInfo,
          });
        }
      } catch (e) {}
    }
  });
  port.start();
}

function sendMessage(args) {
  if (!Array.isArray(args) || args.length < 2) return;
  const [category, action] = args;
  if (category === "chrome") {
    handleChromeCommand(action);
  } else if (category === "youtube") {
    handleYouTubeCommand(action);
  }
}

module.exports = {
  loadPackage,
  unloadPackage,
  addMessagePort,
  sendMessage,
};
