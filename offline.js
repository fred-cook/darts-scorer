const offlineStatus = document.getElementById("offlineStatus");

async function prepareOffline() {
  try {
    await navigator.serviceWorker.register("./sw.js");
    await navigator.serviceWorker.ready;
    if (offlineStatus) offlineStatus.textContent = "Ready for offline play";
  } catch {
    if (offlineStatus) offlineStatus.textContent = "Offline setup unavailable. Try again online over HTTPS.";
  }
}

prepareOffline();
