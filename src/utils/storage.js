import {
    AUTO_FINGER,
    BUTTONS,
    CHAIN_LIGHTNING,
    FIREBALL_DROP,
    HEALING_BUTTON_UPGRADE,
    POLARITY_EVENT,
    RED_LIGHT_EVENT,
    SPAWN_SPEED_UPGRADE,
} from "../data/gameConfig.js";

const GAME_SAVE_KEY = "doNotPressSave";
const GAME_SAVE_VERSION = 1;

function normalizeAmount(value) {
    return Number.isFinite(value) && value >= 0 ? value : 0;
}

function normalizeCount(value, maximum = Number.MAX_SAFE_INTEGER) {
    return Number.isSafeInteger(value) ? Math.min(Math.max(value, 0), maximum) : 0;
}

function isValidIndex(value, length) {
    return Number.isInteger(value) && value >= 0 && value < length;
}

function normalizeCompletedEvents(value, length) {
    return Array.isArray(value)
        ? [...new Set(value.filter((index) => isValidIndex(index, length)))]
        : [];
}

function normalizeGameSave(savedGame) {
    const progress = savedGame?.progress ?? {};
    const upgrades = savedGame?.upgrades ?? {};
    const inventory = savedGame?.inventory ?? {};
    const events = savedGame?.events ?? {};
    const polarityAttemptCount = POLARITY_EVENT.attempts.length;
    const pendingPolarityEventIndex = events.pendingPolarityEventIndex;

    return {
        version: GAME_SAVE_VERSION,
        progress: {
            energy: normalizeAmount(progress.energy),
            highestUnlockedStage: normalizeCount(progress.highestUnlockedStage, BUTTONS.length - 1),
            totalManualPresses: normalizeCount(progress.totalManualPresses),
            bestScore: normalizeAmount(progress.bestScore),
        },
        upgrades: {
            powerLevel: normalizeCount(upgrades.powerLevel),
            healthLevel: normalizeCount(upgrades.healthLevel),
            spawnSpeedLevel: normalizeCount(upgrades.spawnSpeedLevel, SPAWN_SPEED_UPGRADE.levels.length - 1),
            chainLightningLevel: normalizeCount(upgrades.chainLightningLevel, CHAIN_LIGHTNING.levels.length - 1),
            healingButtonLevel: normalizeCount(upgrades.healingButtonLevel, HEALING_BUTTON_UPGRADE.levels.length - 1),
            autoFingerLevel: normalizeCount(upgrades.autoFingerLevel, AUTO_FINGER.levels.length - 1),
            fireballLevel: normalizeCount(upgrades.fireballLevel, FIREBALL_DROP.levels.length - 1),
        },
        inventory: {
            healItemCount: normalizeCount(inventory.healItemCount),
        },
        events: {
            completedGoldenRushes: normalizeCompletedEvents(events.completedGoldenRushes, BUTTONS.length),
            completedRedLightEvents: normalizeCompletedEvents(events.completedRedLightEvents, RED_LIGHT_EVENT.appearances.length),
            polarityEventsPlayed: normalizeCount(events.polarityEventsPlayed, polarityAttemptCount),
            pendingPolarityEventIndex: isValidIndex(pendingPolarityEventIndex, polarityAttemptCount)
                ? pendingPolarityEventIndex
                : -1,
            hasSeenIntro: events.hasSeenIntro === true,
            hasSeenEnding: events.hasSeenEnding === true,
        },
    };
}

function loadGameSave() {
    try {
        return normalizeGameSave(JSON.parse(localStorage.getItem(GAME_SAVE_KEY)));
    } catch {
        return normalizeGameSave();
    }
}

function saveGameSave(gameSave) {
    const normalizedSave = normalizeGameSave(gameSave);

    try {
        localStorage.setItem(GAME_SAVE_KEY, JSON.stringify(normalizedSave));
    } catch {
        // Keep the current session playable when browser storage is unavailable or full.
    }
}

export { GAME_SAVE_KEY, loadGameSave, saveGameSave };
