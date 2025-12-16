import {isConsentPending, elementIsRelatedToCookieConsent, isLikelyAcceptButton, isLikelyManageButton, isLikelyCloseButton, isLikelyRejectButton} from '../utils.js';
const script_element = document.getElementById("dismiss-cookie-banner-automatically-add-event-listener");
const mode = script_element.getAttribute("data-mode");
function isLikelyActionButton(element) {
    if (mode == "accept") {
        return isLikelyAcceptButton(element);
    } else if (mode == "reject") {
        return isLikelyRejectButton(element);
    }
}
const origAddEventListener = Element.prototype.addEventListener;
Element.prototype.addEventListener = function(event_type, handler) {
    if (isConsentPending()) {
        if ((event_type == "click" || event_type == "submit") && elementIsRelatedToCookieConsent(this) && (isLikelyActionButton(this) || isLikelyManageButton(this) || isLikelyCloseButton(this))) {
            console.log(this,".addEventListener("+event_type+",",handler+")");
            this.setAttribute("data-has-handler-set", "");
        }
    } else {
        Element.prototype.addEventListener = origAddEventListener;
    }
    return origAddEventListener.apply(this, arguments);
}