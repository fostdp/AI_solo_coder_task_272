const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 8080;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

app.post('/api/save-result', (req, res) => {
  const { problemType, parameters, results, timestamp } = req.body;
  const filename = `result_${timestamp}.json`;
  const filepath = path.join(DATA_DIR, filename);
  
  fs.writeFile(filepath, JSON.stringify(req.body, null, 2), (err) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, filename });
  });
});

app.get('/api/results', (req, res) => {
  fs.readdir(DATA_DIR, (err, files) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    const results = files.filter(f => f.endsWith('.json')).map(file => {
      const content = fs.readFileSync(path.join(DATA_DIR, file), 'utf8');
      return JSON.parse(content);
    });
    res.json({ success: true, results });
  });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
