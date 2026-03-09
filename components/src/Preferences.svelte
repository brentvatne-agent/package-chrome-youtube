<svelte:options
  customElement={{
    tag: "chrome-youtube-preference",
  }}
/>

<script>
  import { onMount, onDestroy } from "svelte";

  let chromeRunning = false;
  let url = "";
  let title = "";
  let youtubeInfo = null;
  let pollInterval = 3;
  let messagePort = null;

  export let port = null;

  $: if (port && port !== messagePort) {
    messagePort = port;
    setupPort();
  }

  function setupPort() {
    if (!messagePort) return;
    messagePort.onmessage = (event) => {
      const data = event.data;
      if (data.type === "status") {
        chromeRunning = data.chromeRunning;
        url = data.url || "";
        title = data.title || "";
        youtubeInfo = data.youtubeInfo || null;
      }
    };
    messagePort.postMessage({ type: "request-status" });
  }

  function sendCommand(category, action) {
    if (!messagePort) return;
    messagePort.postMessage({ type: "command", category, action });
  }

  function updatePollInterval() {
    if (!messagePort) return;
    const ms = Math.max(1, pollInterval) * 1000;
    messagePort.postMessage({ type: "set-poll-interval", value: ms });
  }

  function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  onMount(() => {
    if (port) {
      messagePort = port;
      setupPort();
    }
  });
</script>

<div class="preferences">
  <div class="section">
    <div class="section-title">Chrome Status</div>
    <div class="status-row">
      <span class="dot" class:connected={chromeRunning}></span>
      <span>{chromeRunning ? "Chrome is running" : "Chrome is not running"}</span>
    </div>
    {#if chromeRunning && title}
      <div class="info-row">
        <span class="info-label">Tab:</span>
        <span class="info-value" title={title}>{title}</span>
      </div>
      <div class="info-row">
        <span class="info-label">URL:</span>
        <span class="info-value" title={url}>{url}</span>
      </div>
    {/if}
  </div>

  {#if youtubeInfo}
    <div class="section">
      <div class="section-title">YouTube</div>
      <div class="info-row">
        <span class="info-label">Video:</span>
        <span class="info-value">{youtubeInfo.title || "Unknown"}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Time:</span>
        <span class="info-value">
          {formatTime(youtubeInfo.progress)} / {formatTime(youtubeInfo.duration)}
        </span>
      </div>
      <div class="info-row">
        <span class="info-label">Status:</span>
        <span class="info-value">{youtubeInfo.playing ? "Playing" : "Paused"}</span>
      </div>
      <div class="controls">
        <button class="ctrl-btn" on:click={() => sendCommand("youtube", "previous")} title="Previous">
          &#9198;
        </button>
        <button class="ctrl-btn" on:click={() => sendCommand("youtube", "pause")} title="Pause">
          &#9208;
        </button>
        <button class="ctrl-btn" on:click={() => sendCommand("youtube", "play")} title="Play">
          &#9654;
        </button>
        <button class="ctrl-btn" on:click={() => sendCommand("youtube", "next")} title="Next">
          &#9197;
        </button>
      </div>
    </div>
  {/if}

  <div class="section">
    <div class="section-title">Settings</div>
    <div class="setting-row">
      <label for="poll-interval">Poll interval (seconds):</label>
      <input
        id="poll-interval"
        type="number"
        min="1"
        max="60"
        bind:value={pollInterval}
        on:change={updatePollInterval}
        class="input"
      />
    </div>
  </div>

  <div class="section">
    <div class="section-title">Setup Note</div>
    <div class="note">
      Chrome must have "Allow JavaScript from Apple Events" enabled.
      Go to Chrome menu: View &gt; Developer &gt; Allow JavaScript from Apple Events.
      This is required for YouTube video info and smart play/pause.
    </div>
  </div>
</div>

<style>
  .preferences {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 8px;
    font-family: sans-serif;
    font-size: 12px;
    color: #e0e0e0;
  }
  .section {
    background: #1a1a2e;
    border: 1px solid #333;
    border-radius: 6px;
    padding: 8px;
  }
  .section-title {
    font-size: 11px;
    color: #888;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 6px;
  }
  .status-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #666;
  }
  .dot.connected {
    background: #4caf50;
  }
  .info-row {
    display: flex;
    gap: 4px;
    margin-top: 4px;
    overflow: hidden;
  }
  .info-label {
    color: #888;
    flex-shrink: 0;
  }
  .info-value {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .controls {
    display: flex;
    gap: 4px;
    margin-top: 8px;
    justify-content: center;
  }
  .ctrl-btn {
    background: #2a2a4a;
    border: 1px solid #444;
    border-radius: 4px;
    color: #e0e0e0;
    padding: 4px 10px;
    font-size: 14px;
    cursor: pointer;
    transition: background 0.15s;
  }
  .ctrl-btn:hover {
    background: #3a3a6a;
  }
  .setting-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .input {
    background: #2a2a4a;
    border: 1px solid #444;
    border-radius: 4px;
    color: #e0e0e0;
    padding: 2px 6px;
    width: 50px;
    font-size: 12px;
  }
  .note {
    color: #999;
    font-size: 11px;
    line-height: 1.4;
  }
</style>
