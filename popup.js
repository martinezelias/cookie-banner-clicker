const hostname = document.getElementById("hostname");
const general_config_description = document.getElementById("general_config_description");
const global_mode_inputs = document.getElementsByName("global_mode");
const specific_mode_inputs = document.getElementsByName("specific_mode");
const add_specific_config_button = document.getElementById("add_specific_config_button");
const remove_specific_config_button = document.getElementById("remove_specific_config_button");
const [tab] = await chrome.tabs.query({active: !0, currentWindow: !0});
function saveConfig(config) {
    chrome.storage.sync.set(config);
}
async function getGlobalMode() {
    return (await chrome.storage.sync.get("global_mode")).global_mode || {};
}
function setGlobalMode(mode) {
    saveConfig({global_mode: mode});
    updateIcon();
}
async function getDomainSpecificMode() {
    return (await chrome.storage.sync.get("domain_specific_mode")).domain_specific_mode || {};
}
async function getDomainSpecificModeForCurrentPage() {
    return (await getDomainSpecificMode())[hostname.innerText];
}
async function setDomainSpecificMode(mode) {
    let domain_specific_mode = await getDomainSpecificMode();
    domain_specific_mode[hostname.innerText] = mode;
    saveConfig({domain_specific_mode});
    updateIcon();
    /*chrome.runtime.sendMessage({
        command: "toggle_extension",
        tabId: tab.id,
        value: mode
    });*/
}
async function removeDomainSpecificMode() {
    let domain_specific_mode = await getDomainSpecificMode();
    if (domain_specific_mode[hostname.innerText]){
        delete domain_specific_mode[hostname.innerText];
        chrome.storage.sync.set({
            domain_specific_mode
        })
    }
    updateIcon();
}
async function updateIcon() {
    chrome.runtime.sendMessage({
        command: "update_icon"
    })
}
function removeAllSiteDataAndReloadPage() {
    const activeTabUrl = tab.url;
    const urlObject = new URL(activeTabUrl);
    const webpageOrigin = urlObject.origin;
    console.log(webpageOrigin);
    chrome.browsingData.remove(
        {
          origins: [webpageOrigin],
          since: 0 // Remove data from all time
        },
        {
          appcache: true,
          cache: true,
          cacheStorage: true,
          cookies: true,
          fileSystems: true,
          indexedDB: true,
          localStorage: true,
          serviceWorkers: true,
          webSQL: true
        },
        () => {
          console.log(`All browsing data for ${webpageOrigin} removed.`);
          // Optionally, reload the tab or display a notification
          chrome.tabs.reload();
        }
      );
}
async function addSpecificConfig() {
    const global_mode = await getGlobalMode();
    setDomainSpecificMode(global_mode);
    document.querySelector(`[name="specific_mode"][value="${global_mode}"]`).checked = true;
    general_config_description.innerText = "En las demás páginas";
    document.querySelector(".add-specific-config").classList.add("animated");
    document.querySelector(".specific-config-container").classList.add("animated");
    document.querySelector(".specific-config").classList.add("animated");
    document.body.classList.add("show-specific-config");
}
async function removeSpecificConfig() {
    const domain_specific_mode = await getDomainSpecificModeForCurrentPage();
    removeDomainSpecificMode();
    if (domain_specific_mode != await getGlobalMode()) {
        removeAllSiteDataAndReloadPage();
    }
    general_config_description.innerText = "Cookie Banner Clicker";
    document.querySelector(".add-specific-config").classList.add("animated");
    document.querySelector(".specific-config-container").classList.add("animated");
    document.querySelector(".specific-config").classList.add("animated");
    document.body.classList.remove("show-specific-config");
}
hostname.innerText = tab.url.split("/")[2];
chrome.storage.sync.get("global_mode", (result) => {
    if (result.global_mode) {
        document.querySelector(`[name="global_mode"][value="${result.global_mode}"]`).checked = true;
    }
});
chrome.storage.sync.get("domain_specific_mode", (result) => {
    if (result.domain_specific_mode && result.domain_specific_mode[hostname.innerText]) {
        document.querySelector(`[name="specific_mode"][value="${result.domain_specific_mode[hostname.innerText]}"]`).checked = true;
        general_config_description.innerText = "En las demás páginas";
        document.body.classList.add("show-specific-config");
    }
})
global_mode_inputs.forEach(input => input.addEventListener("click", async(event)=>{
    let mode = event.target.getAttribute("value");
    setGlobalMode(mode);
    if (!await getDomainSpecificModeForCurrentPage()) {
        removeAllSiteDataAndReloadPage();
    }
}));
specific_mode_inputs.forEach(input => input.addEventListener("click", (event)=>{
    let mode = event.target.getAttribute("value");
    setDomainSpecificMode(mode);
    removeAllSiteDataAndReloadPage();
}));
add_specific_config_button.addEventListener("click", addSpecificConfig);
remove_specific_config_button.addEventListener("click", removeSpecificConfig);