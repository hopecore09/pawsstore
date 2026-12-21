const PRODUCTION_API_URL = '';

const isLocal = ['localhost', '127.0.0.1', ''].includes(window.location.hostname);

window.PAWSSTORE_API_URL = isLocal || !PRODUCTION_API_URL ? 'http://localhost:3000/api' : PRODUCTION_API_URL;
