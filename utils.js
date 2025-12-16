async function giveConsent(mode, element = document.documentElement) {
    let banner_dismissed;
        console.log("giveConsent,element:",element);
        console.log("mode:",mode);
        let button_comparator;
        if (mode == "accept") {
            button_comparator = isLikelyAcceptButton;
        } else if (mode == "reject") {
            button_comparator = isLikelyRejectButton;
        }
        let is_hidden = walkUpUntil(element, isHidden);
        if (!is_hidden) {
            banner_dismissed = await findButtonAndClick(element, button_comparator);
        }
        if (banner_dismissed) {
            localStorage.setItem("cookie_consent_automator_status", mode == "accept" ? "accepted" : "rejected");
        }
    return banner_dismissed;
}
function isConsentPending() {
    const consent_status = localStorage.getItem('cookie_consent_automator_status');
    return !consent_status;
}
function clickIfConsentPending(element) {
    if (isConsentPending()) {
        element.click();
        console.log("Click A, element:",element);
    }
}
function isHidden(el) {
    var style = window.getComputedStyle(el);
    return (style.display === 'none' || style.visibility === 'hidden');
}
async function doClick(element) {
    console.log("Do click in:",element);
    if (element.getAttribute("type") != "submit" && !element.onclick) {
        if (document.readyState == "complete") {
            clickIfConsentPending(element);
        } else {
            window.addEventListener("load", function() {
                clickIfConsentPending(element);
            });
        }
        console.log("Wait handler-set in", element.parentElement);
        await waitForElmIn("[data-has-handler-set]", element.parentElement);
    }
    if (element.getAttribute("data-has-handler-set") !== null || element.getAttribute("type") == "submit" || element.onclick) {
        element.click();
        console.log("Click B, element:",element);
        element.removeAttribute("data-has-handler-set");
        return true;
    }
}
async function findButtonAndClick(node, isSpecifiedButton) {
    console.log('localStorage.getItem("cookie_consent_automator_status"):',localStorage.getItem("cookie_consent_automator_status"));
    let manage_button, close_button;
    let specified_button_found = await walkUpUntilAsync(node, async (current_node) => {
        let buttons = current_node.querySelectorAll("button, a, [role='button'], input[type='submit']");
        for (const button of buttons) {
            if (elementIsRelatedToCookieConsent(button)) {
                if (isSpecifiedButton(button)) {
                    console.log("Action button");
                    let result = await doClick(button);
                    return result;
                } else if (!manage_button && isLikelyManageButton(button)) {
                    console.log("Manage button");
                    manage_button = button;
                } else if (!close_button && isLikelyCloseButton(button)) {
                    console.log("Close button");
                    close_button = button;
                }
            }
        }
    });
    if (specified_button_found) {
        return true;
    } else if (manage_button) {
        await doClick(manage_button, false);
        /*let root_node = node;
        while (root_node.parentElement) {
            root_node = root_node.parentElement;
        }
        buttons = root_node.querySelectorAll("button, [role='button'], input[type='submit']");
        console.log("after_manage_buttons:",buttons);
        for (let button of buttons) {
            if (isSpecifiedButton(button) && elementIsRelatedToCookieConsent(button)) {
                await doClick(button);
                break;
            }
        }*/
        return;
    } else if (close_button) {
        return await doClick(close_button);
    }
}
function isIgnoredElement(node) {
    return node.nodeName == 'INPUT' || node.nodeName == 'TEXTAREA' || node.nodeName == 'SCRIPT' || node.nodeName == 'STYLE' || node.nodeName == 'HTML' || node.nodeName == 'HEAD' || node.nodeName == 'BODY';
}
function containsIgnoredWords(text_to_compare) {
    let text = text_to_compare.toLowerCase();
    let regexp = /\b(allowfullscreen)\b|\b(by continuing)\b|\b(al continuar)\b|\b(you)\b|\b(allowallselection)\b|\b(by clicking)\b|\b(al hacer clic)\b\|\b(al hacer click)\b/;
    
    if (text.match(regexp)) {
        return true;
    } else if(
        text.indexOf('allowfullscreen') > -1 ||
        text.indexOf('by continuing') > -1 ||
        text.indexOf('al continuar') > -1 ||
        text.indexOf('you') > -1 ||
        text.indexOf('allowallselection') > -1 ||
        text.indexOf('by clicking') > -1 ||
        text.indexOf('al hacer clic') > -1 ||
        text.indexOf('al hacer click') > -1 ||
        text.indexOf('accept-charset') > -1 ||
        text.indexOf('pouvez') > -1 ||
        text.indexOf('pourrez') > -1 ||
        text.indexOf('nos permite') > -1
    ) {
        return true;
    }
}
function containsAccept(text_to_compare) {
    let text = text_to_compare.toLowerCase();
    let regexp = /\b(accept)\b|\b(zaakceptuj)\b|\b(entendi)\b|\b(ok)\b|\b(sunt de acord)\b|\b(d'acord)\b|\b(prihvaćam)\b|\b(akceptuj)\b|\b(okay)\b|\b(zgoda)\b|\b(zamknij)\b|\b(akceptuję)\b|\b(se strinjam)\b|\b(aceitar)\b|\b(rozumiem)\b|\b(akkoord)\b|\b(sprejmi)\b|\b(akceptuę)\b|\b(slažem)\b|\b(stimme zu)\b|\b(agree)\b|\b(przyjmij)\b|\b(akzeptieren)\b|\b(прийняти)\b|\b(yes, i’m happy)\b|\b(súhlasím)\b|\b(aceptar)\b|\b(accepter)\b|\b(sluiten)\b|\b(i understand)\b|\b(godkänn)\b|\b(confirm my choices)\b|\b(alle erlauben)\b|\b(понятно)\b|\b(allow all)\b|\b(permitir todas)\b|\b(permitir cookies)\b/;
    
    if (text.match(regexp)) {
        return true;
    } else if(
        text.indexOf('accept') > -1 ||
        text.indexOf('zaakceptuj') > -1 ||
        text.indexOf('entendi') > -1 ||
        text.indexOf('sunt de acord') > -1 ||
        text.indexOf('d\'acord') > -1 ||
        text.indexOf('prihvaćam') > -1 ||
        text.indexOf('akceptuj') > -1 ||
        text.indexOf('zgoda') > -1 ||
        text.indexOf('zamknij') > -1 ||
        text.indexOf('akceptuję') > -1 ||
        text.indexOf('se strinjam.') > -1 ||
        text.indexOf('aceitar') > -1 ||
        text.indexOf('akkoord') > -1 ||
        text.indexOf('rozumiem') > -1 ||
        text.indexOf('akkoord') > -1 ||
        text.indexOf('sprejmi') > -1 ||
        text.indexOf('akkoord') > -1 ||
        text.indexOf('akceptuę') > -1 ||
        text.indexOf('godkänn') > -1 ||
        text.indexOf('acepto') > -1 ||
        text.indexOf('ja, dat is prima') > -1 ||
        text.indexOf('confirm my choices') > -1 ||
        text.indexOf('понятно') > -1 ||
        text.indexOf('allow all') > -1 ||
        text.indexOf('permitir todas') > -1 ||
        text.indexOf('permitir cookies') > -1 ||
        text.indexOf('aceptar') > -1 ||
        text.indexOf('alles akzeptieren') > -1 ||
        text.indexOf('acceptă') > -1
    ) {
        return true;
    }
}
function containsReject(text_to_compare) {
    let text = text_to_compare.toLowerCase();
    let regexp = /\b(reject)\b|\b(deny)\b|\b(not okay)\b|\b(declínio)\b|\b(disagree)\b|\b(rechazar)\b|\b(denegar)\b|\b(decline)\b|\b(refuse)\b|\b(without accept)\b|\b(sin aceptar)\b|\b(sans accepter)\b|\b(ablehnen)\b|\b(refuză)\b/;
    
    if (text.match(regexp)) {
        return true;
    } else if(
        text.indexOf('reject') > -1 ||
        text.indexOf('deny') > -1 ||
        text.indexOf('not okay') > -1 ||
        text.indexOf('declínio') > -1 ||
        text.indexOf('disagree') > -1 ||
        text.indexOf('rechazar') > -1 ||
        text.indexOf('denegar') > -1 ||
        text.indexOf('decline') > -1 ||
        text.indexOf('refuse') > -1 ||
        text.indexOf('without accept') > -1 ||
        text.indexOf('sin aceptar') > -1 ||
        text.indexOf('sans accepter') > -1 ||
        text.indexOf('ablehnen') > -1 ||
        text.indexOf('refuză') > -1
    ) {
        return true;
    }
}
function containsManage(text_to_compare) {
    let text = text_to_compare.toLowerCase();
    let regexp = /\b(manage)\b|\b(settings)\b|\b(customize)\b|\b(customise)\b|\b(parametrer)\b|\b(administrar)\b|\b(gestionar)\b|\b(choose)\b|\b(elegir)\b/;
    
    if (text.match(regexp)) {
        return true;
    } else if (
        text.indexOf('configur') > -1
    ) {
        return true;
    }
}
function containsManageAttribute(text_to_compare) {
    let text = text_to_compare.toLowerCase();
    let regexp = /(?:\b|_)manage(?=\b|_)|(?:\b|_)settings(?=\b|_)|(?:\b|_)customize(?=\b|_)|(?:\b|_)choose(?=\b|_)/;
    if (text.match(regexp)) {
        return true;
    }
}
function containsClose(text_to_compare) {
    let text = text_to_compare.toLowerCase();
    let regexp = /\b(cerrar)\b|\b(close)\b|\b(dismiss)\b|\b(ocultar)\b|\b(got it!)\b/;
    
    if (text.match(regexp)) {
        return true;
    }
}
function containsCloseAttribute(text_to_compare) {
    let text = text_to_compare.toLowerCase();
    let regexp = /(?:\b|_)cerrar(?=\b|_)|(?:\b|_)close(?=\b|_)|(?:\b|_)dismiss(?=\b|_)/;
    if (text.match(regexp)) {
        return true;
    }
}
function isLikelyAcceptText(text) {
    return !containsIgnoredWords(text) && containsAccept(text) && !containsReject(text);
}
function isLikelyAcceptButton(el) {
    let isLikelyAcceptText_result = isLikelyAcceptText(el.textContent);
    let containsAcceptWithinAttributes_result = containsAcceptWithinAttributes(el);
    let isLikelyAcceptButton = (el.textContent && isLikelyAcceptText_result) || containsAcceptWithinAttributes_result;
    if (isLikelyAcceptButton) {
        console.log("[isLikelyAcceptButton] el:",el);
        console.trace();
        console.log("[isLikelyAcceptButton](",el.textContent,"&&",isLikelyAcceptText_result,") ||",containsAcceptWithinAttributes_result);
    }
    return (el.textContent && isLikelyAcceptText_result) || containsAcceptWithinAttributes_result;
}
function isLikelyRejectText(text) {
    return !containsIgnoredWords(text) && !containsAccept(text) && containsReject(text);
}
function isLikelyRejectButton(el) {
    let isLikelyRejectText_result = isLikelyRejectText(el.textContent);
    let containsRejectWithinAttributes_result = containsRejectWithinAttributes(el);
    let isLikelyRejectButton = (el.textContent && isLikelyRejectText_result) || containsRejectWithinAttributes_result;
    if (isLikelyRejectButton) {
        console.log("[isLikelyRejectButton](",el.textContent,"&&",isLikelyRejectText_result,") ||",containsRejectWithinAttributes_result);
    }
    return (el.textContent && isLikelyRejectText_result) || containsRejectWithinAttributes_result;
}
function isLikelyManageButton(el) {
    let containsManage_result = containsManage(el.textContent);
    let containsManageWithinAttributes_result = containsManageWithinAttributes(el);
    let isLikelyManageButton = (el.textContent && containsManage_result) || containsManageWithinAttributes_result;
    if (isLikelyManageButton) {
        console.log("[isLikelyManageButton](",el.textContent,"&&",containsManage_result,") ||",containsManageWithinAttributes_result);
    }
    return (el.textContent && containsManage_result) || containsManageWithinAttributes_result;
}
function isLikelyCloseButton(el) {
    let containsClose_result = containsClose(el.textContent);
    let containsCloseWithinAttributes_result = containsCloseWithinAttributes(el);
    let isLikelyCloseButton = (el.textContent && containsClose_result) || containsCloseWithinAttributes_result;
    if (isLikelyCloseButton) {
        console.log("[isLikelyCloseButton](",el.textContent,"&&",containsClose_result,") ||",containsCloseWithinAttributes_result);
    }
    return (el.textContent && containsClose_result) || containsCloseWithinAttributes_result;
}
function containsIgnoredAttributeName(attribute) {
    return ["href","src","title"].includes(attribute) || (attribute != 'data-testid' && attribute.indexOf('data-') > -1) || attribute.indexOf('aria-') > -1;
}
function containsIgnoredAttributeValue(attribute) {
    return attribute.indexOf('https://') > -1 || attribute.indexOf('http://') > -1 || attribute.indexOf('onetrust') > -1;
}
function containsAcceptWithinAttributes(el) {
    for (let att, i = 0, atts = el.attributes; i < atts.length; i++) {
        att = atts[i];
        if (!containsIgnoredAttributeName(att.nodeName) && !containsIgnoredAttributeValue(att.nodeValue) && (isLikelyAcceptText(att.nodeName) || isLikelyAcceptText(att.nodeValue))) {
            console.log("[containsAcceptWithinAttributes]",att.nodeName,",",att.nodeValue);
            return true;
        }
    }
    return false;
}
function containsRejectWithinAttributes(el) {
    for (let att, i = 0, atts = el.attributes; i < atts.length; i++) {
        att = atts[i];
        if (!containsIgnoredAttributeName(att.nodeName) && !containsIgnoredAttributeValue(att.nodeValue) && (isLikelyRejectText(att.nodeName) || isLikelyRejectText(att.nodeValue))) {
            console.log("[containsRejectWithinAttributes]",att.nodeName,",",att.nodeValue);
            return true;
        }
    }
    return false;
}
function containsManageWithinAttributes(el) {
    for (let att, i = 0, atts = el.attributes; i < atts.length; i++) {
        att = atts[i];
        if (!containsIgnoredAttributeName(att.nodeName) && !containsIgnoredAttributeValue(att.nodeValue) && (containsManageAttribute(att.nodeName) || containsManageAttribute(att.nodeValue))) {
            console.log("[containsManageWithinAttributes]",att.nodeName,",",att.nodeValue);
            return true;
        }
    }
    return false;
}
function containsCloseWithinAttributes(el) {
    for (let att, i = 0, atts = el.attributes; i < atts.length; i++) {
        att = atts[i];
        if (!containsIgnoredAttributeName(att.nodeName) && !containsIgnoredAttributeValue(att.nodeValue) && (containsCloseAttribute(att.nodeName) || containsCloseAttribute(att.nodeValue))) {
            console.log("[containsCloseWithinAttributes]",att.nodeName,",",att.nodeValue);
            return true;
        }
    }
    return false;
}
function containsCookieText(text_to_compare) {
    let text = text_to_compare.toLowerCase();
    return (text.indexOf('cookie') > -1 ||
    text.indexOf('consent') > -1 ||
    text.indexOf('ciasteczek') > -1 ||
    text.indexOf('piškotke') > -1 ||
    text.indexOf('kolačiće') > -1);
}
function getCookieTextNodes(element, visitedElements) {
    return document.createNodeIterator(element,NodeFilter.SHOW_TEXT,(node)=>filterCookieNodeAndExcludeVisited(node,visitedElements));
}
function containsCookieAttribute(text_to_compare) {
    let text = text_to_compare.toLowerCase();
    let regexp = /(?:\b|_)usercentrics(?=\b|_)|(?:\b|_)uc-main-dialog(?=\b|_)|(?:\b|_)uc-center-container(?=\b|_)|(?:\b|_)ccc-module(?=\b|_)|(?:\b|_)cc-window(?=\b|_)|(?:\b|_)cmpbox(?=\b|_)|(?:\b|_)gdpr(?=\b|_)|(?:\b|_)didomi(?=\b|_)/;
    if (text.match(regexp)) {
        return true;
    } else {
        return containsCookieText(text);
    }
}
function containsCookieWithinAttributes(el) {
    for (let att, i = 0, atts = el.attributes; i < atts.length; i++) {
        att = atts[i];
        if (!containsIgnoredAttributeName(att.nodeName) && !containsIgnoredAttributeValue(att.nodeValue) && (containsCookieAttribute(att.nodeName) || containsCookieAttribute(att.nodeValue))) {
            return true;
        }
    }
    return false;
}
function walkUpUntil(element, callback) {
    for (let el = element; el; el = el.parentElement) {
        const result = callback(el);
        if (result) return result;
    }
}
async function walkUpUntilAsync(element, callback) {
    for (let el = element; el; el = el.parentElement) {
        const result = await callback(el);
        if (result) return result;
    }
}
function elementIsRelatedToCookieConsent(el) {
    return walkUpUntil(el, containsCookieWithinAttributes);
}
function waitForElmIn(elm_selector, node_to_observe) {
    return new Promise(resolve => {
        if (node_to_observe.querySelectorAll(elm_selector).length > 0) {
            return resolve(node_to_observe.querySelectorAll(elm_selector));
        }

        const observer = new MutationObserver(mutations => {
            if (isConsentPending()) {
                if (node_to_observe.querySelectorAll(elm_selector).length > 0) {
                    console.log("waitForElmIn observer DISCONNECT");
                    observer.disconnect();
                    resolve(node_to_observe.querySelectorAll(elm_selector));
                }
            } else {
                console.log("waitForElmIn observer DISCONNECT");
                observer.disconnect();
            }
        });

        // If you get "parameter 1 is not of type 'Node'" error, see https://stackoverflow.com/a/77855838/492336
        observer.observe(node_to_observe, {
            childList: true,
            subtree: true,
            attributes: true
        });
    });
}
function visitedElement(el, visitedElements) {
    let wasVisited = visitedElements.includes(el);
    if (!wasVisited) {
        visitedElements.push(el);
    }
    return wasVisited;
}
function excludeVisited(node, visitedElements) {
    return visitedElement(node,visitedElements)?NodeFilter.FILTER_SKIP:NodeFilter.FILTER_ACCEPT;
}
function filterCookieNodeAndExcludeVisited(node, visitedElements) {
    if(node && node.parentElement && !isIgnoredElement(node.parentElement) &&
    containsCookieText(node.textContent) && elementIsRelatedToCookieConsent(node.parentElement)) {
        return excludeVisited(node, visitedElements);
    } else {
        return NodeFilter.FILTER_SKIP;
    }
}
class Mutex {
    constructor() {
      this._locked = false;
      this._queue = [];
    }
  
    // Devuelve una Promise que se resuelve con la función unlock()
    lock() {
      return new Promise(resolve => {
        if (!this._locked) {
          this._locked = true;
          resolve(this._unlock.bind(this));
        } else {
          this._queue.push(resolve);
        }
      });
    }
  
    _unlock() {
      if (this._queue.length > 0) {
        // Pasar el unlock al siguiente en la cola
        const nextResolve = this._queue.shift();
        nextResolve(this._unlock.bind(this));
      } else {
        this._locked = false;
      }
    }
  
    // Conveniencia: correr una función dentro de la sección crítica
    async runExclusive(callback) {
      const unlock = await this.lock();
      try {
        return await callback();
      } finally {
        unlock();
      }
    }
  
    // Intento sin bloqueo: devuelve true si obtuvo el lock, false si no
    tryLock() {
      if (!this._locked) {
        this._locked = true;
        return () => this._unlock();
      }
      return null;
    }
}  
async function acceptCookieWithFrameworkHandler() {
    let acceptButton = document.getElementById("onetrust-accept-btn-handler");
    if (acceptButton) {
        console.log('localStorage.setItem("cookie_consent_automator_status", "accepted")');
        localStorage.setItem("cookie_consent_automator_status", "accepted");
        acceptButton.click();
        console.log("Clicked",acceptButton);
        return true;
    } else {
        let manageButton = document.getElementById("onetrust-pc-btn-handler");
        if (manageButton) {
            console.log("Clicked",manageButton);
            manageButton.click();
        }
        let switches = await waitForElmIn(".category-switch-handler", document.body);
        console.log(switches);
        for (let i = 0; i < switches.length; i++) {
            switches[i].checked = true;
        }
        let confirmMyChoicesButton = document.getElementsByClassName("save-preference-btn-handler onetrust-close-btn-handler")[0];
        if (confirmMyChoicesButton) {
            console.log('localStorage.setItem("cookie_consent_automator_status", "accepted")');
            localStorage.setItem("cookie_consent_automator_status", "accepted");
            confirmMyChoicesButton.click();
            console.log("Clicked",confirmMyChoicesButton);
            return true;
        }
    }
}
async function rejectCookieWithFrameworkHandler() {
    let rejectButtonInMain = document.getElementById("onetrust-reject-all-handler");
    if (rejectButtonInMain) {
        console.log('localStorage.setItem("cookie_consent_automator_status", "rejected")');
        localStorage.setItem("cookie_consent_automator_status", "rejected");
        rejectButtonInMain.click();
        console.log("Clicked",rejectButtonInMain);
        return true;
    } else {
        let manageButton = document.getElementById("onetrust-pc-btn-handler");
        if (manageButton) {
            console.log("Clicked",manageButton);
            manageButton.click();
        }
        let switches = await waitForElmIn(".category-switch-handler", document.body);
        let rejectButtonInDetails = document.getElementsByClassName("ot-pc-refuse-all-handler")[0];
        if (rejectButtonInDetails) {
            console.log("Clicked",rejectButtonInDetails);
            console.log('localStorage.setItem("cookie_consent_automator_status", "rejected")');
            localStorage.setItem("cookie_consent_automator_status", "rejected");
            rejectButtonInDetails.click();
            return true;
        } else {
            console.log(switches);
            for (let i = 0; i < switches.length; i++) {
                switches[i].checked = false;
            }
            let confirmMyChoicesButton = document.getElementsByClassName("save-preference-btn-handler onetrust-close-btn-handler")[0];
            if (confirmMyChoicesButton) {
                console.log("Clicked",confirmMyChoicesButton);
                console.log('localStorage.setItem("cookie_consent_automator_status", "rejected")');
                localStorage.setItem("cookie_consent_automator_status", "rejected");
                confirmMyChoicesButton.click();
                return true;
            }
        }
    }
}
export {acceptCookieWithFrameworkHandler, rejectCookieWithFrameworkHandler, containsAccept, containsReject, containsCookieText, elementIsRelatedToCookieConsent, getCookieTextNodes, giveConsent, isConsentPending, isHidden, isLikelyAcceptButton, isLikelyRejectButton, isLikelyManageButton, isLikelyCloseButton, isIgnoredElement, Mutex, waitForElmIn};