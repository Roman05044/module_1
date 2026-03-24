const test = require('node:test');
const assert = require('node:assert');
const { getCosineSimilarity } = require('./analyzer.js');

test('100% match for identical texts', () => {
    const text = "Це тестовий документ для перевірки алгоритму штучного інтелекту.";
    const score = getCosineSimilarity(text, text);
    assert.strictEqual(Math.round(score), 1);
});

test('EMPTY_TEXT error on spaces', () => {
    assert.throws(() => {
        getCosineSimilarity("Нормальний текст", "   ");
    }, new Error("EMPTY_TEXT"));
});

test('EMPTY_TEXT error on symbols only', () => {
    assert.throws(() => {
        getCosineSimilarity("Нормальний текст", "!@#$%^&*()");
    }, new Error("EMPTY_TEXT"));
});