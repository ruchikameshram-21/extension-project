document.addEventListener("DOMContentLoaded", () => {

    // Show blocked URL
    try {
        const url = document.referrer || location.href;
        document.getElementById("blockedUrl").textContent = new URL(url).hostname;
    } catch {
        document.getElementById("blockedUrl").textContent = "Blocked Site";
    }

    // Back button
    const btn = document.getElementById("backBtn");
    if (btn) {
        btn.addEventListener("click", () => {
            window.history.back();
        });
    }

});