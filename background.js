chrome.runtime.onInstalled.addListener(async function (details) {
    const global_mode = (await chrome.storage.sync.get("global_mode")).global_mode;
    if (!global_mode) {
        chrome.storage.sync.set({
            global_mode: "accept"
        });
    }
    const domain_specific_mode = (await chrome.storage.sync.get("domain_specific_mode")).domain_specific_mode;
    if (!domain_specific_mode) {
        chrome.storage.sync.set({
            domain_specific_mode: {}
        });
    }
});
async function getGlobalMode() {
    return (await chrome.storage.sync.get("global_mode")).global_mode || {};
}
async function getDomainSpecificMode() {
    return (await chrome.storage.sync.get("domain_specific_mode")).domain_specific_mode || {};
}
async function getHostname() {
    let tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs.length > 0) {
        const activeTab = tabs[0];
        return activeTab.url.split("/")[2];
    } else {
        console.log("No active tab found in the current window.");
    }
}
async function getSelectedMode() {
    let specific_mode = (await getDomainSpecificMode())[await getHostname()];
    let global_mode = await getGlobalMode();
    //console.log(await getAllStorage());
    return specific_mode || (!specific_mode && await getGlobalMode());
}
async function updateExtensionIcon() {
    let newIconPath = {
        "128": "/images/"+(await getSelectedMode())+"-mode.png"
     };
    chrome.action.setIcon({
        path: newIconPath
    });
}
chrome.tabs.onActivated.addListener(updateExtensionIcon);
chrome.tabs.onUpdated.addListener(updateExtensionIcon);
chrome.runtime.onMessage.addListener(
    async function(request, sender, sendResponse) {
        console.log(request);
        if (request.command == "update_icon") {
            const mode = await getSelectedMode()
            console.log(`/images/${mode}-mode.png`);
            chrome.action.setIcon({ path: `/images/${mode}-mode.png`});
        } else if (request.command == "clear_site_data") {
            const origin = await getHostname();
            chrome.browsingData.remove(
                {
                  origins: [origin],
                  since: 0 // Remove data from all time
                },
                {
                  appcache: true,
                  cache: true,
                  cacheStorage: true,
                  cookies: true,
                  downloads: true,
                  fileSystems: true,
                  formData: true,
                  history: true,
                  indexedDB: true,
                  localStorage: true,
                  passwords: true,
                  serviceWorkers: true,
                  webSQL: true
                },
                () => {
                  console.log(`All browsing data for ${origin} removed.`);
                  // Optionally, reload the tab or display a notification
                  console.log("sender:",sender);
                  //chrome.tabs.reload(tab.id);
                }
              );
        }
    }
);
(async function () {
    const mode = await getSelectedMode();
    chrome.action.setIcon({ path: `/images/${mode}-mode.png`});
})();