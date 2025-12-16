(async () => {
    const TRANSCEND_AIRGAP_SCRIPT_SELECTOR = "script[src*='transcend'][src*='airgap.js']";
    const airgap_script = document.querySelector(TRANSCEND_AIRGAP_SCRIPT_SELECTOR);
    airgap_script.addEventListener("load", function onAirgapReadySetConsent(airgap_auth) {
        console.log(airgap_auth);
        // Stub airgap.js ready queue
        if (!self?.airgap?.ready) {
            self.airgap = {
              readyQueue: [],
              ready(callback) {
                this.readyQueue.push(callback);
              },
              ...self?.airgap,
            };
        }
        // Wait for airgap.js core to load
        self.airgap.ready((airgap) => {
            const script_element = document.getElementById("dismiss-cookie-banner-automatically-airgap-set-consent");
            const mode = script_element.getAttribute("data-mode");
            if (mode == "accept") {
                airgap.optIn(airgap_auth);
                console.log("Transcend airgap script opt-in (accept cookies)");
            } else if (mode == "reject") {
                airgap.optOut(airgap_auth);
                console.log("Transcend airgap script opt-out (reject cookies)");
            }
            script_element.remove();
        });
    });
})()