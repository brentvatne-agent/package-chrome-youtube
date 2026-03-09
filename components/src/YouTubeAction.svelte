<svelte:options
  customElement={{
    tag: "youtube-action",
  }}
/>

<script>
  import { onMount } from "svelte";

  let selectedAction = "toggle";

  const actions = [
    { value: "toggle", label: "Toggle Play/Pause" },
    { value: "play", label: "Play" },
    { value: "pause", label: "Pause" },
    { value: "next", label: "Next Video" },
    { value: "previous", label: "Previous Video" },
    { value: "mute", label: "Mute" },
    { value: "volume-up", label: "Volume Up" },
    { value: "volume-down", label: "Volume Down" },
    { value: "seek-forward", label: "Seek Forward (+10s)" },
    { value: "seek-back", label: "Seek Back (-10s)" },
    { value: "fullscreen", label: "Fullscreen" },
    { value: "speed-up", label: "Speed Up" },
    { value: "speed-down", label: "Speed Down" },
    { value: "captions", label: "Captions" },
    { value: "theater", label: "Theater Mode" },
  ];

  export let config = "";

  $: {
    try {
      const parsed = JSON.parse(config);
      if (parsed && parsed.script) {
        const match = parsed.script.match(
          /gps\("package-chrome-youtube",\s*"youtube",\s*"([^"]+)"\)/,
        );
        if (match) {
          selectedAction = match[1];
        }
      }
    } catch (e) {}
  }

  function handleChange() {
    const script = `gps("package-chrome-youtube", "youtube", "${selectedAction}")`;
    const event = new CustomEvent("config-update", {
      detail: { script },
      bubbles: true,
      composed: true,
    });
    dispatchEvent(event);
  }

  function dispatchEvent(event) {
    const el = document.querySelector("youtube-action");
    if (el) el.dispatchEvent(event);
  }
</script>

<div class="container">
  <label class="label">YouTube Action</label>
  <select bind:value={selectedAction} on:change={handleChange} class="select">
    {#each actions as action}
      <option value={action.value}>{action.label}</option>
    {/each}
  </select>
</div>

<style>
  .container {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 4px;
    font-family: sans-serif;
  }
  .label {
    font-size: 11px;
    color: #aaa;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .select {
    background: #1a1a2e;
    color: #e0e0e0;
    border: 1px solid #333;
    border-radius: 4px;
    padding: 4px 8px;
    font-size: 12px;
    outline: none;
    cursor: pointer;
  }
  .select:hover {
    border-color: #ff0000;
  }
  .select:focus {
    border-color: #ff0000;
    box-shadow: 0 0 0 1px #ff0000;
  }
</style>
