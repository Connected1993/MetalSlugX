const fs = require('fs');
const http = require('http');
const path = require('path');

const port = Number(process.env.ENEMY_DEBUG_PORT || 8787);
const logPath = path.join(__dirname, 'enemy-log.jsonl');

fs.writeFileSync(logPath, '', 'utf8');

function send(res, status, body = '') {
    res.writeHead(status, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'content-type',
        'Content-Type': 'text/plain; charset=utf-8',
    });
    res.end(body);
}

const server = http.createServer((req, res) => {
    if (req.method === 'OPTIONS') {
        send(res, 204);
        return;
    }

    if (req.method !== 'POST' || req.url !== '/enemy-log') {
        send(res, 404, 'not found');
        return;
    }

    let body = '';
    req.setEncoding('utf8');
    req.on('data', chunk => {
        body += chunk;
        if (body.length > 1024 * 1024) {
            req.destroy();
        }
    });

    req.on('end', () => {
        try {
            const parsed = JSON.parse(body);
            fs.appendFileSync(logPath, `${JSON.stringify({
                receivedAt: new Date().toISOString(),
                ...parsed,
            })}\n`, 'utf8');
            send(res, 204);
        } catch (error) {
            send(res, 400, String(error));
        }
    });
});

server.listen(port, '127.0.0.1', () => {
    console.log(`Enemy debug server listening on http://127.0.0.1:${port}/enemy-log`);
    console.log(`Writing logs to ${logPath}`);
});
