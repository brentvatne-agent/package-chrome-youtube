<svelte:options
  customElement={{
    tag: "chrome-action",
  }}
/>

<script>
  import { onMount } from "svelte";

  let selectedAction = "reload";

  const actions = [
    { value: "reload", label: "Reload Page" },
    { value: "new-tab", label: "New Tab" },
    { value: "close-tab", label: "Close Tab" },
    { value: "next-tab", label: "Next Tab" },
    { value: "prev-tab", label: "Previous Tab" },
    { value: "back", label: "Back" },
    { value: "forward", label: "Forward" },
    { value: "find", label: "Find" },
    { value: "fullscreen", label: "Fullscreen" },
    { value: "devtools", label: "DevTools" },
  ];

  export let config = "";

  $: {
    try {
      const parsed = JSON.parse(config);
      if (parsed && parsed.script) {
        const match = parsed.script.match(
          /gps\("package-chrome-youtube",\s*"chrome",\s*"([^"]+)"\)/,
        );
        if (match) {
          selectedAction = match[1];
        }
      }
    } catch (e) {}
  }

  function handleChange() {
    const script = `gps("package-chrome-youtube", "chrome", "${selectedAction}")`;
    const event = new CustomEvent("config-update", {
      detail: { script },
      bubbles: true,
      composed: true,
    });
    dispatchEvent(event);
  }

  function dispatchEvent(event) {
    const el = document.querySelector("chrome-action");
    if (el) el.dispatchEvent(event);
  }
</script>

<div class="container">
  <label class="label">Chrome Action</label>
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
    border-color: #4285f4;
  }
  .select:focus {
    border-color: #4285f4;
    box-shadow: 0 0 0 1px #4285f4;
  }
</style>
