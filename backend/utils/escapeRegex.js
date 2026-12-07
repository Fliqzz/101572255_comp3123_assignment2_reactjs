// Escapes characters that have special meaning in regular expressions so that
// user-supplied search text is matched literally (prevents regex injection / ReDoS).
module.exports = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
