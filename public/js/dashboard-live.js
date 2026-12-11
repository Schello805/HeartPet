(function registerDashboardLive() {
  let timer;
  let activeRequest;
  let refreshCurrent = () => {};

  function init() {
    clearInterval(timer);
    activeRequest?.abort();
    activeRequest = null;
    refreshCurrent = () => {};
    const root = document.querySelector(".dashboard-page .main-content-inner");
    if (!root || !root.querySelector("[data-dashboard-live-part]")) return;

    async function refresh() {
      if (document.hidden || !root.isConnected || activeRequest) return;
      const request = new AbortController();
      activeRequest = request;
      const timeout = setTimeout(() => request.abort(), 25_000);
      const status = root.querySelector("[data-dashboard-refresh-status]");
      try {
        const response = await fetch("/api/dashboard/live", { signal: request.signal, headers: { Accept: "text/html" } });
        if (!response.ok || response.redirected) throw new Error("Messwerte nicht erreichbar");
        const html = await response.text();
        if (request.signal.aborted || !root.isConnected) return;
        const fragment = new DOMParser().parseFromString(html, "text/html");
        fragment.querySelectorAll("[data-dashboard-live-part]").forEach((updated) => {
          const current = root.querySelector(`[data-dashboard-live-part="${updated.dataset.dashboardLivePart}"]`);
          if (current && !current.contains(document.activeElement)) current.replaceChildren(...updated.childNodes);
        });
        if (status) status.hidden = true;
      } catch {
        if (root.isConnected && activeRequest === request && status) {
          status.textContent = "Messwerte konnten nicht aktualisiert werden. Der letzte Stand bleibt sichtbar.";
          status.hidden = false;
        }
      } finally {
        clearTimeout(timeout);
        if (activeRequest === request) activeRequest = null;
      }
    }

    refreshCurrent = refresh;
    refresh();
    timer = setInterval(refresh, 60_000);
  }

  window.HeartPetFeatures?.register("dashboard-live", init, { contexts: ["page"] });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshCurrent(); });
})();
