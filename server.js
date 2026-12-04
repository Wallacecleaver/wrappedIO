// Serveur autonome pour VPS/Docker : sert public/ et monte les routes api/ (compatibles Vercel).
const express = require('express'), path = require('path');
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use('/api/stremio', require('./api/stremio.js'));
app.use('/api/trakt', require('./api/trakt.js'));
app.use('/api/config', require('./api/config.js'));
app.use('/api/admin', require('./api/admin.js'));
app.get('/admin', (q, r) => r.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.use(express.static(path.join(__dirname, 'public')));
app.listen(process.env.PORT || 3000, () => console.log('wrappedIO prêt sur :' + (process.env.PORT || 3000)));
