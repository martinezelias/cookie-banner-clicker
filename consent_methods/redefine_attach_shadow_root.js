import {elementIsRelatedToCookieConsent, getCookieTextNodes, giveConsent, isConsentPending, Mutex} from '../utils.js';
const script_element = document.getElementById("dismiss-cookie-banner-automatically-attach-shadow-root");
const mode = script_element.getAttribute("data-mode");
const mutationObserver = new MutationObserver(async function(mutations) {
    for (let j = 0; j < mutations.length; ++j) {
        if (isConsentPending()) {
            let mutation = mutations[j];
            let node = mutation.target;
            let text_node, cookie_text_nodes = getCookieTextNodes(node, visitedElements);
            while (isConsentPending() && (text_node=cookie_text_nodes.nextNode())) {
                console.log("containsCookieText,text:",text_node);
                await mutex.runExclusive(async () => {
                    if (!isConsentPending() || await giveConsent(mode, text_node.parentElement)) {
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
});
let visitedElements = [];
const mutex = new Mutex();
const origAttach = Element.prototype.attachShadow;
Element.prototype.attachShadow = function(init) {
    let new_shadow_root = origAttach.call(this, init);
    if (elementIsRelatedToCookieConsent(this)) {
        mutationObserver.observe(new_shadow_root, {
          subtree: true,
          childList: true,
          attributes: true
        });
        console.log("New shadowRoot observed:",new_shadow_root);
    }
    return new_shadow_root;
};