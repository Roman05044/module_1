const express = require('express');
const fileUpload = require('express-fileupload');
const fs = require('fs');
const path = require('path');
const logEvent = require('./logger.js');
const config = require('./config.json');
const { getCosineSimilarity } = require('./analyzer.js');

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

        let similarityScore;
        try {
            similarityScore = getCosineSimilarity(baseText, userText);
        } catch (err) {
            if (err.message === "EMPTY_TEXT") {
                logEvent('warning', 'Завантажено файл без значущого тексту.');
                return res.status(400).json({ error: 'Файл порожній або не містить придатного тексту для аналізу.' });
            }
            throw err;
        }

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