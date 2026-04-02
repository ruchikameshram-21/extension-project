// Shield Extension - Background Service Worker
// Handles declarativeNetRequest rule set toggling and dynamic custom rules

const RULE_SETS = {
    adult: 'adult_rules',
    shopping: 'shopping_rules'
};

// Dynamic rule ID ranges (to avoid collision with static rules)
const DYNAMIC_ADULT_START = 10000;
const DYNAMIC_SHOPPING_START = 20000;
const DYNAMIC_CUSTOM_START = 30000;

// Initialize extension state on install
chrome.runtime.onInstalled.addListener(async () => {
    const stored = await chrome.storage.sync.get(['adultBlocked', 'shoppingBlocked', 'customSites']);

    const defaults = {
        adultBlocked: stored.adultBlocked ?? false,
        shoppingBlocked: stored.shoppingBlocked ?? false,
        customSites: stored.customSites ?? []
    };

    await chrome.storage.sync.set(defaults);

    await applyRuleSet('adult', defaults.adultBlocked);
    await applyRuleSet('shopping', defaults.shoppingBlocked);
    await applyCustomSiteRules(defaults.customSites);
});

// Re-apply rules on browser startup (service workers can be killed)
chrome.runtime.onStartup.addListener(async () => {
    const { adultBlocked, shoppingBlocked, customSites } = await chrome.storage.sync.get([
        'adultBlocked', 'shoppingBlocked', 'customSites'
    ]);
    await applyRuleSet('adult', adultBlocked ?? false);
    await applyRuleSet('shopping', shoppingBlocked ?? false);
    await applyCustomSiteRules(customSites ?? []);
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message).then(sendResponse).catch(err => {
        console.error('[Shield] Error handling message:', err);
        sendResponse({ success: false, error: err.message });
    });
    return true;
});

async function handleMessage(message) {
    switch (message.action) {
        case 'toggleAdult':
            await applyRuleSet('adult', message.enabled);
            await chrome.storage.sync.set({ adultBlocked: message.enabled });
            return { success: true };

        case 'toggleShopping':
            await applyRuleSet('shopping', message.enabled);
            await chrome.storage.sync.set({ shoppingBlocked: message.enabled });
            return { success: true };

        case 'addCustomSite': {
            const { customSites = [] } = await chrome.storage.sync.get('customSites');
            const domain = normalizeDomain(message.domain);
            if (!domain) return { success: false, error: 'Invalid domain' };
            if (customSites.includes(domain)) return { success: false, error: 'Already added' };

            const updated = [...customSites, domain];
            await chrome.storage.sync.set({ customSites: updated });
            await applyCustomSiteRules(updated);
            return { success: true, domain };
        }

        case 'removeCustomSite': {
            const { customSites = [] } = await chrome.storage.sync.get('customSites');
            const updated = customSites.filter(s => s !== message.domain);
            await chrome.storage.sync.set({ customSites: updated });
            await applyCustomSiteRules(updated);
            return { success: true };
        }

        case 'getState': {
            const state = await chrome.storage.sync.get(['adultBlocked', 'shoppingBlocked', 'customSites']);
            return { success: true, ...state };
        }

        default:
            return { success: false, error: 'Unknown action' };
    }
}

// Enable or disable a static rule set
async function applyRuleSet(type, enabled) {
    const ruleSetId = RULE_SETS[type];
    try {
        if (enabled) {
            await chrome.declarativeNetRequest.updateEnabledRulesets({
                enableRulesetIds: [ruleSetId],
                disableRulesetIds: []
            });
        } else {
            await chrome.declarativeNetRequest.updateEnabledRulesets({
                enableRulesetIds: [],
                disableRulesetIds: [ruleSetId]
            });
        }
    } catch (err) {
        console.error(`[Shield] Failed to toggle ruleset ${ruleSetId}:`, err);
        throw err;
    }
}

// Build dynamic rules for custom sites
async function applyCustomSiteRules(sites) {
    const existingDynamic = await chrome.declarativeNetRequest.getDynamicRules();
    const toRemove = existingDynamic
        .filter(r => r.id >= DYNAMIC_CUSTOM_START)
        .map(r => r.id);

    const addRules = sites.map((domain, index) => ({
        id: DYNAMIC_CUSTOM_START + index,
        priority: 1,
        action: {
            type: 'redirect',
            redirect: { extensionPath: '/blocked.html' }
        },
        condition: {
            urlFilter: `||${domain}^`,
            resourceTypes: ['main_frame']
        }
    }));

    await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: toRemove,
        addRules
    });
}

// Strip protocol/www and normalize a domain string
function normalizeDomain(input) {
    try {
        let d = input.trim().toLowerCase();
        if (!d.startsWith('http')) d = 'https://' + d;
        const url = new URL(d);
        return url.hostname.replace(/^www\./, '');
    } catch {
        return null;
    }
}
chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.sync.set({
        aadhaarEnabled: true,
        panEnabled: true,
        bankEnabled: true,
        ifscEnabled: true,
        creditCardEnabled: true,
        phoneEnabled: false,
        passportEnabled: true
    });
});