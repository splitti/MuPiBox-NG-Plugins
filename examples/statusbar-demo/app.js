// A parent has to switch the symbol on in the Admin before it appears.
(async () => {
  const sdk = window.MuPiBoxSDK;
  const state = document.getElementById('state');
  const supported = await sdk.supports('statusbar.set');
  async function show(change) {
    try {
      const result = await change();
      state.textContent = result?.approved === false ? 'Waiting for the parents to allow the symbol.' : 'Done.';
    } catch (error) {
      state.textContent = String(error?.message || error);
    }
  }
  if (!supported) { state.textContent = 'This box has no status bar for apps.'; return; }
  document.getElementById('on').onclick = () => show(() => sdk.statusbar.set({icon: 'on', text: 'ON'}));
  document.getElementById('off').onclick = () => show(() => sdk.statusbar.clear());
})();
