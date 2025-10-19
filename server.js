const express = require('express');
const multer = require('multer');
const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DATA_FILE = path.join(__dirname, 'data.json');

fs.ensureDirSync(UPLOAD_DIR);
if (!fs.existsSync(DATA_FILE)) fs.writeJsonSync(DATA_FILE, {});

app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.json());

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const fname = `${Date.now()}-${Math.random().toString(36).slice(2,9)}${ext}`;
    cb(null, fname);
  }
});
const upload = multer({ storage, limits: { fileSize: 1024*1024*1024 } }); // 1GB max

// Subir video (solo tú usarás esto)
app.post('/api/upload', upload.single('video'), async (req,res)=>{
  try{
    const file = req.file;
    if(!file) return res.status(400).json({error:'No se subió ningún archivo'});

    const data = await fs.readJson(DATA_FILE);
    if(!data['magis2']) data['magis2'] = [];
    data['magis2'].push({ filename:file.filename, originalName:file.originalname, uploadedAt: Date.now() });
    await fs.writeJson(DATA_FILE, data, {spaces:2});

    res.json({ ok:true });
  }catch(err){
    console.error(err);
    res.status(500).json({error:'Error en el servidor'});
  }
});

// Listar videos (público)
app.get('/api/list', async (req,res)=>{
  const data = await fs.readJson(DATA_FILE);
  const list = data['magis2'] || [];
  const host = req.get('host');
  const proto = req.protocol;
  const mapped = list.map(v=>({ ...v, url:`${proto}://${host}/uploads/${v.filename}` }));
  res.json(mapped);
});

app.listen(PORT, ()=>console.log(`Servidor Magis2 listo en http://localhost:${PORT}`));
