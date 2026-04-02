// =======================
// 🔥 SETTINGS (REAL-TIME)
// =======================
let currentSettings = {};

function getSettings(callback) {
    chrome.storage.sync.get(
        {
            aadhaarEnabled: true,
            panEnabled: true,
            bankEnabled: true,
            ifscEnabled: true,
            creditCardEnabled: true,
            phoneEnabled: true,
            passportEnabled: true
        },
        (settings) => {
            currentSettings = settings;
            callback(settings);
        }
    );
}

// 🔁 LISTEN FOR TOGGLE CHANGES
chrome.storage.onChanged.addListener((changes) => {
    for (let key in changes) {
        currentSettings[key] = changes[key].newValue;
    }
    console.log("⚙ Settings Updated:", currentSettings);
});

// =======================
// 🔥 DETECTION LOGIC
// =======================
function detect(text) {
    if (!text) return null;

    
const patterns = {
    aadhaarEnabled: /\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b/,
    panEnabled: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/,
    creditCardEnabled: /\b(?:\d[ -]*?){13,16}\b/,
    bankEnabled: /\b\d{9,18}\b/,
    ifscEnabled: /\b[A-Z]{4}0[A-Z0-9]{6}\b/,
    phoneEnabled: /\b[6-9]\d{9}\b/,
    passportEnabled: /\b[A-Z][0-9]{7}\b/
};

const order = [
    "aadhaarEnabled",
    "panEnabled",
    "creditCardEnabled",
    "bankEnabled",
    "ifscEnabled",
    "phoneEnabled",
    "passportEnabled"
];

for (let key of order) {
    if (currentSettings[key] && patterns[key].test(text)) {
        console.log("✅ Detected:", key);
        return key;
    }
}

return null;


}

// =======================
// 🔥 REMOVE ONLY SENSITIVE DATA
// =======================
function removeSensitiveData(value, type) {
    const patterns = {
        aadhaarEnabled: /\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b/g,
        panEnabled: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
        creditCardEnabled: /\b(?:\d[ -]*?){13,16}\b/g,
        bankEnabled: /\b\d{9,18}\b/g,
        ifscEnabled: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
        phoneEnabled: /\b[6-9]\d{9}\b/g,
        passportEnabled: /\b[A-Z][0-9]{7}\b/g
    };

   
return value.replace(patterns[type], "");


}

// =======================
// 🔥 POPUP HANDLER
// =======================
function blockPage(type) {

   
if (document.getElementById("dlp-popup")) return;

const overlay = document.createElement("div");
overlay.id = "dlp-popup";

overlay.style.position = "fixed";
overlay.style.top = "0";
overlay.style.left = "0";
overlay.style.width = "100%";
overlay.style.height = "100%";
overlay.style.zIndex = "999999";
overlay.style.background = "rgba(0,0,0,0.85)";

const iframe = document.createElement("iframe");

const sensitiveTypes = [
    "aadhaarEnabled",
    "panEnabled",
    "creditCardEnabled",
    "bankEnabled",
    "ifscEnabled"
];

if (sensitiveTypes.includes(type)) {
    iframe.src = chrome.runtime.getURL("popup-sensitive.html");
} else {
    iframe.src = chrome.runtime.getURL("popup-site.html");
}

iframe.style.width = "100%";
iframe.style.height = "100%";
iframe.style.border = "none";

overlay.appendChild(iframe);
document.body.appendChild(overlay);


}

// =======================
// 🔥 INPUT DETECTION (MAIN LOGIC)
// =======================
function handleInput() {

    
// 🔥 INPUT EVENT
document.addEventListener("input", (e) => {
    const el = e.target;

    let value = "";

    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        value = el.value;
    } else if (el.isContentEditable) {
        value = el.innerText;
    } else {
        return;
    }

    if (!value) return;

    const result = detect(value);

    if (result) {
        console.log("🚫 BLOCKED:", result);

        if (el.value !== undefined) {
            el.value = removeSensitiveData(el.value, result);
        }

        if (el.innerText !== undefined) {
            el.innerText = removeSensitiveData(el.innerText, result);
        }

        blockPage(result);
    }

}, true);

// 🔥 KEYUP (GMAIL FIX)
document.addEventListener("keyup", (e) => {
    const el = e.target;
    const value = el.value || el.innerText || "";

    const result = detect(value);

    if (result) {
        if (el.value !== undefined) {
            el.value = removeSensitiveData(el.value, result);
        }

        if (el.innerText !== undefined) {
            el.innerText = removeSensitiveData(el.innerText, result);
        }

        blockPage(result);
    }
}, true);

// 🔥 PASTE BLOCK
document.addEventListener("paste", (e) => {
    const pasteData = (e.clipboardData || window.clipboardData).getData("text");

    const result = detect(pasteData);

    if (result) {
        e.preventDefault();
        console.log("🚫 BLOCKED (paste):", result);
        blockPage(result);
    }
});


}

// =======================
// 🔥 INIT
// =======================
function init() {

    
if (!document.body) {
    setTimeout(init, 100);
    return;
}

console.log("🔥 DLP ACTIVE (FINAL VERSION)");

handleInput();


}

// =======================
// 🔥 START
// =======================
getSettings(() => {
    init();
});
