export default defineBackground(() => {
  console.log('Jellyfin Native Player background service started.', { id: browser.runtime.id });
});
