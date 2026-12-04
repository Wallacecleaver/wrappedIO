const store = require('../lib/store');
module.exports = (req, res) => { res.setHeader('cache-control', 'no-store'); res.json({ christmas: store.settings().christmas }); };
