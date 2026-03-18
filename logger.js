const fs = require('fs');
const config = require('./config.json');

function logEvent(type, message) {
    const date = new Date().toISOString();
    const logMessage = `[${date}] [${type.toUpperCase()}]: ${message}\n`;
    
    fs.appendFileSync(config.logFilePath, logMessage, 'utf8');
    console.log(logMessage.trim());
}

module.exports = logEvent;