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

    if (tokens1.length === 0 || tokens2.length === 0) {
        throw new Error("EMPTY_TEXT");
    }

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

module.exports = { getCosineSimilarity };