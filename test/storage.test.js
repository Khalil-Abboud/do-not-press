import assert from "node:assert/strict";
import { test } from "node:test";
import {
    BUTTONS,
    HEALING_BUTTON_UPGRADE,
    POLARITY_EVENT,
} from "../src/data/gameConfig.js";
import { GAME_SAVE_KEY, loadGameSave, saveGameSave } from "../src/utils/storage.js";

function mockStorage(context, storage) {
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
    context.after(() => {
        if (original) {
            Object.defineProperty(globalThis, "localStorage", original);
        } else {
            delete globalThis.localStorage;
        }
    });
}

test("a valid save keeps existing progress, upgrades and a pending event", (context) => {
    const stored = new Map();
    mockStorage(context, {
        getItem: (key) => stored.get(key) ?? null,
        setItem: (key, value) => stored.set(key, value),
    });

    const save = loadGameSave();
    save.progress = { energy: 150, highestUnlockedStage: 2, totalManualPresses: 400, bestScore: 80 };
    save.upgrades = {
        powerLevel: 4, healthLevel: 2, spawnSpeedLevel: 3, chainLightningLevel: 1,
        healingButtonLevel: 2, autoFingerLevel: 1, fireballLevel: 1,
    };
    save.inventory.healItemCount = 2;
    save.events = {
        completedGoldenRushes: [0], completedRedLightEvents: [0], polarityEventsPlayed: 1,
        pendingPolarityEventIndex: 1, hasSeenIntro: true, hasSeenEnding: false,
    };
    stored.set(GAME_SAVE_KEY, JSON.stringify(save));

    assert.deepEqual(loadGameSave(), save);
    saveGameSave({ ...save, progress: { ...save.progress, energy: 200 } });
    assert.equal(loadGameSave().progress.energy, 200);
});

test("invalid saved values cannot become array indices or negative resources", (context) => {
    const invalidSave = {
        progress: { energy: -10, highestUnlockedStage: 99, totalManualPresses: 2.5, bestScore: 42 },
        upgrades: { chainLightningLevel: 0.5, spawnSpeedLevel: -2, healingButtonLevel: 99 },
        inventory: { healItemCount: -1 },
        events: {
            completedGoldenRushes: [0, 0, "0", -1, 0.5, 99],
            completedRedLightEvents: [1, null, 99],
            polarityEventsPlayed: 99,
            pendingPolarityEventIndex: 0.5,
        },
    };
    mockStorage(context, {
        getItem: () => JSON.stringify(invalidSave),
    });

    const save = loadGameSave();

    assert.deepEqual(save.progress, {
        energy: 0, highestUnlockedStage: BUTTONS.length - 1, totalManualPresses: 0, bestScore: 42,
    });
    assert.equal(save.upgrades.chainLightningLevel, 0);
    assert.equal(save.upgrades.spawnSpeedLevel, 0);
    assert.equal(save.upgrades.healingButtonLevel, HEALING_BUTTON_UPGRADE.levels.length - 1);
    assert.equal(save.inventory.healItemCount, 0);
    assert.deepEqual(save.events.completedGoldenRushes, [0]);
    assert.deepEqual(save.events.completedRedLightEvents, [1]);
    assert.equal(save.events.polarityEventsPlayed, POLARITY_EVENT.attempts.length);
    assert.equal(save.events.pendingPolarityEventIndex, -1);
});

test("malformed JSON falls back to a fresh save", (context) => {
    mockStorage(context, { getItem: () => "{" });

    const save = loadGameSave();

    assert.equal(save.progress.energy, 0);
    assert.equal(save.events.hasSeenIntro, false);
    assert.equal(save.events.pendingPolarityEventIndex, -1);
});

test("storage access and quota errors do not escape save handling", (context) => {
    mockStorage(context, {
        getItem() {
            throw new DOMException("Storage blocked", "SecurityError");
        },
        setItem() {
            throw new DOMException("Storage full", "QuotaExceededError");
        },
    });

    const save = loadGameSave();

    assert.equal(save.progress.highestUnlockedStage, 0);
    assert.doesNotThrow(() => saveGameSave(save));
});
