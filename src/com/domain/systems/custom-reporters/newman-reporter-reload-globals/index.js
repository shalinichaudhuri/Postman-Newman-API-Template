const fs = require('fs');
module.exports = function (newman, options) {
    const globalsFilePath = options && options.globalsPath;

    if (!globalsFilePath) {
        console.warn('[reload-globals] No globalsPath provided.');
        return;
    }

    newman.on('beforeRequest', function (err, args) {
        if (err) return;

        try {
            const raw = fs.readFileSync(globalsFilePath, 'utf8');
            const json = JSON.parse(raw);

            // Only update the "token" key
            const tokenObj = json.values.find(v => v.key === 'token');
            if (tokenObj) {
                // This sets the token in Newman memory for the upcoming request
                if (args && args.cursor && args.cursor.globals) {
                    args.cursor.globals.values.forEach(v => {
                        if (v.key === 'token') v.value = tokenObj.value;
                    });
                }
                console.log(`[reload-globals] Token updated for request: ${args.item.name}`);
            } else {
                console.warn('[reload-globals] No "token" key found in globals file.');
            }

        } catch (readErr) {
            console.error('[reload-globals] Failed to reload globals:', readErr.message);
        }
    });
};
