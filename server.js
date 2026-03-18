const express = require('express');
const fileUpload = require('express-fileupload');
const fs = require('fs');
const path = require('path');
const logEvent = require('./logger');
const config = require('./config.json');

const app = express();
const PORT = 3000;

app.use(express.static('public'));
app.use(fileUpload({
    limits: { fileSize: 2 * 1024 * 1024 },
    abortOnLimit: true
}));

app.get('/api/config', (req, res) => {
    res.json(config);
});

function getCosineSimilarity(text1, text2) {
    const stopWords = new Set([
        "але", "щоб", "для", "над", "під", "між", "про", "через", 
        "при", "там", "тут", "коли", "тоді", "вже", "його", "вони", 
        "вона", "він", "вас", "нас", "так", "чи", "що", "як", "це",
        "від", "або", "та", "до", "на", "із", "за", "ми", "ви", "їх",
        "був", "була", "було", "були", "буде", "тільки", "тому"
    ]);

    const tokenize = (text) => {
        if (!text) return [];
        return String(text)
            .toLowerCase()
            .replace(/[\u0000\uFEFF\uFFFE]/g, '')
            .match(/[а-яіїєґa-z0-9]+/gi)
            ?.filter(w => w.length > 2 && !stopWords.has(w)) || [];
    };

    const tokens1 = tokenize(text1);
    const tokens2 = tokenize(text2);

    if (tokens1.length === 0 || tokens2.length === 0) return 0;

    const getTF = (tokens) => {
        const tf = {};
        tokens.forEach(token => {
            tf[token] = (tf[token] || 0) + 1;
        });
        return tf;
    };

    const tf1 = getTF(tokens1);
    const tf2 = getTF(tokens2);

    const allTokens = new Set([...Object.keys(tf1), ...Object.keys(tf2)]);

    let dotProduct = 0;
    let mag1 = 0;
    let mag2 = 0;

    allTokens.forEach(token => {
        let df = 0;
        if (tf1[token]) df++;
        if (tf2[token]) df++;

        const idf = 1 + Math.log(2 / df); 

        const val1 = (tf1[token] || 0) * idf;
        const val2 = (tf2[token] || 0) * idf;

        dotProduct += val1 * val2;
        mag1 += val1 * val1;
        mag2 += val2 * val2;
    });

    mag1 = Math.sqrt(mag1);
    mag2 = Math.sqrt(mag2);

    if (mag1 === 0 || mag2 === 0) return 0;
    return dotProduct / (mag1 * mag2);
}

app.post('/api/check', (req, res) => {
    try {
        logEvent('info', 'Користувач ініціював перевірку файлу.');

        if (!req.files || Object.keys(req.files).length === 0) {
            logEvent('error', 'Файл не було завантажено.');
            return res.status(400).json({ error: 'Будь ласка, оберіть файл для завантаження.' });
        }

        const uploadedFile = req.files.document;

        if (path.extname(uploadedFile.name) !== '.txt') {
            logEvent('warning', `Спроба завантажити неправильний формат: ${uploadedFile.name}`);
            return res.status(400).json({ error: 'Підтримуються лише файли формату .txt' });
        }

        const userText = uploadedFile.data.toString('utf8');
        
        if (!fs.existsSync(config.baseDocumentPath)) {
            throw new Error('Базовий документ для порівняння не знайдено на сервері.');
        }
        
        const baseText = fs.readFileSync(config.baseDocumentPath, 'utf8');

        const similarityScore = getCosineSimilarity(baseText, userText);
        const matchPercentage = (similarityScore * 100).toFixed(2);

        const resultMessage = `Рівень збігу: ${matchPercentage}%`;
        logEvent('success', `Перевірка успішна. ${resultMessage}`);

        const reportContent = `--- Звіт про перевірку на плагіат ---\nДата: ${new Date().toLocaleString()}\nФайл: ${uploadedFile.name}\nРезультат: ${resultMessage}\n-----------------------------------\n`;
        fs.appendFileSync(config.reportFilePath, reportContent);

        res.json({ 
            success: true, 
            percentage: matchPercentage,
            message: `Перевірку завершено. Звіт збережено у ${config.reportFilePath}`
        });

    } catch (error) {
        logEvent('error', `Критична помилка сервера: ${error.message}`);
        res.status(500).json({ error: 'Сталася внутрішня помилка сервера. Спробуйте пізніше.' });
    }
});

app.listen(PORT, () => {
    logEvent('info', `Сервер запущено на http://localhost:${PORT}`);
});