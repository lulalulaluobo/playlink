export default defineBackground(() => {
  console.log('PlayLink background service started.', { id: browser.runtime.id });
});
