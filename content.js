import {acceptCookieWithFrameworkHandler, rejectCookieWithFrameworkHandler, getCookieTextNodes, giveConsent, isConsentPending, isHidden, Mutex, waitForElmIn} from '../utils.js';
export async function main() {
    class Consenter {
        constructor(mode) {
            if (!mode) {
                throw new Error("Required parameter missing: mode");
            }
            this.mode = mode;
            this.consentMethods = [this.redefineAddEventListener, this.transcendAirgapSetConsent, this.shadowRootSetConsent, this.oneTrustSetConsent, this.generalSetConsent];
        }
        async redefineAddEventListener() {
            const s = document.createElement("script");
            s.type = "module";
            s.id = "dismiss-cookie-banner-automatically-add-event-listener";
            s.setAttribute("data-mode", this.mode);
            s.src = chrome.runtime.getURL("consent_methods/redefine_add_event_listener.js");
            s.onload = function() { this.remove(); };
            (document.head || document.documentElement).appendChild(s);
        }
        async transcendAirgapSetConsent() {
            const TRANSCEND_AIRGAP_SCRIPT_SELECTOR = "script[src*='transcend'][src*='airgap.js']";
            const airgap_script = (await waitForElmIn(TRANSCEND_AIRGAP_SCRIPT_SELECTOR, document))[0];
            if (airgap_script) {
                console.log('localStorage.setItem("cookie_consent_automator_status", "' + this.mode + 'ed")');
                localStorage.setItem("cookie_consent_automator_status", this.mode + "ed");
                const s = document.createElement("script");
                s.id = "dismiss-cookie-banner-automatically-airgap-set-consent";
                s.setAttribute("data-mode", this.mode);
                s.src = chrome.runtime.getURL("consent_methods/transcend_airgap_set_consent.js");
                (document.head || document.documentElement).appendChild(s);
            }
        }
        async shadowRootSetConsent() {
            const s = document.createElement('script');
            s.type = "module";
            s.id = "dismiss-cookie-banner-automatically-attach-shadow-root";
            s.setAttribute("data-mode", this.mode);
            s.src = chrome.runtime.getURL('consent_methods/redefine_attach_shadow_root.js');
            s.onload = function() { this.remove(); };
            (document.head || document.documentElement).appendChild(s);
        }
        async oneTrustSetConsent() {
            const ONETRUST_BANNER_SELECTOR = "#onetrust-consent-sdk";
            const onetrust_banner = (await waitForElmIn(ONETRUST_BANNER_SELECTOR, document))[0];
            let frameworkHandlerResult;
            if (this.mode == "accept") {
                frameworkHandlerResult = await acceptCookieWithFrameworkHandler(onetrust_banner);
            } else if (this.mode == "reject") {
                frameworkHandlerResult = await rejectCookieWithFrameworkHandler(onetrust_banner);
            }
            console.log("frameworkHandlerResult:",frameworkHandlerResult);
            if (frameworkHandlerResult) {
            }
        }
        async generalSetConsent() {
            let resZIndexBlock = {};
            let removedElements = 0;
            let visitedElements = [];
            const mutex = new Mutex();
            if(isConsentPending()) {
                    let mutationObserver = new MutationObserver((async function(mutations) {
                            for (let j = 0; j < mutations.length; ++j) {
                                if (isConsentPending()) {
                                    let mutation = mutations[j];
                                    let node = mutation.target;
                                    let text_node, cookie_text_nodes = getCookieTextNodes(node, visitedElements);
                                    if (mutation.type == "attributes" && !isHidden(node)) {
                                        cookie_text_nodes = getCookieTextNodes(node, []);
                                    } else {
                                        cookie_text_nodes = getCookieTextNodes(node, visitedElements);
                                    }
                                    while (text_node=cookie_text_nodes.nextNode()) {
                                        console.log("containsCookieText,text:",text_node);
                                        await mutex.runExclusive(async () => {
                                            if (!isConsentPending() || await giveConsent(this.mode, text_node.parentElement)) {
                                                console.log("mutationObserver DISCONNECT");
                                                mutationObserver.disconnect();
                                                return;
                                            }
                                        });
                                    }
                                } else {
                                    console.log("mutationObserver DISCONNECT");
                                    mutationObserver.disconnect();
                                    return;
                                }
                            }
                    }).bind(this));
                    console.log("mutationObserver OBSERVE");
                    mutationObserver.observe(document.documentElement, {
                        subtree: true,
                        childList: true,
                        attributes: true
                    });
                  
                    /*let countInterval = 0;
                  
                    const myInterval = setInterval(async function () {
                        if(!localStorage.getItem('clickCookieAccept') && countInterval < 1) {
                            console.log("Interval,startFullScan,countInterval:",countInterval);
                            if (await startFullScan(visitedElements)) {
                                mutationObserver.disconnect();
                            }
                            countInterval = countInterval + 1;
                        } else {
                            clearInterval(myInterval);
                        }
                    }, 1000);*/
                  
            }
        }
        async tryToSetConsent() {
            for (let consentMethod of this.consentMethods) {
                consentMethod.call(this);
            }
        }
    }
    let selected_mode = await getSelectedMode();
    if (selected_mode != "off" && isConsentPending()) {
        let consentStrategy = new Consenter(selected_mode);
        consentStrategy.tryToSetConsent();
        window.addEventListener("load", function() {
            window.setTimeout(() => {
                if (isConsentPending()) {
                    localStorage.setItem("cookie_consent_automator_status", "timeout");
                }
            }, 10000);
        });
    }
}

/*function getElementOwnText(element) {
  return Array.from(element.childNodes).reduce((accumulator, node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return accumulator + node.textContent;
    }
    return accumulator;
  }, '');
}*/
async function getGlobalMode() {
    return (await chrome.storage.sync.get("global_mode")).global_mode || {};
}
async function getDomainSpecificMode() {
    return (await chrome.storage.sync.get("domain_specific_mode")).domain_specific_mode || {};
}
/*async function getAllStorage() {
    return JSON.stringify(await chrome.storage.sync.get(null));
}*/
async function getSelectedMode() {
    let specific_mode = (await getDomainSpecificMode())[window.location.hostname];
    let global_mode = await getGlobalMode();
    console.log("[CookieAccept] MODO:",specific_mode?specific_mode+" (específico)":global_mode+" (global)");
    //console.log(await getAllStorage());
    return specific_mode || (!specific_mode && await getGlobalMode());
}