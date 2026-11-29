// O backend serve o próprio frontend. Live Server usa a porta 3000.
window.PULSEMINE_API_URL = location.port === "5500" || location.protocol === "file:" ? "http://localhost:3000/api" : location.origin + "/api";
