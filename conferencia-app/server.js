const express = require("express");
const cors = require("cors");
const { exec } = require("child_process");
const path = require("path");
const bodyParser = require("body-parser");
const axios = require('axios');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');

const SECRET = 'ativalog-super-chave-secreta';
const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.static("public"));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json()); // para application/json
app.use(express.json());    // segurança extra para JSON também

// Caminho absoluto para o PHP instalado
const PHP_PATH = "C:\\php\\php.exe";

// 📸 ROTA NOVA: Conferência com foto — deve vir ANTES das genéricas
app.post("/api/conferir_com_foto", async (req, res) => {
  const { ctrc, imagem_base64 } = req.body;

  if (!ctrc || !imagem_base64) {
    return res.status(400).json({ sucesso: false, erro: "CTRC ou imagem ausente" });
  }

  try {
    const conn = await mysql.createConnection({
      host: "pjt_sinapse.mysql.dbaas.com.br",
      user: "pjt_sinapse",
      password: "PjtSinapse@25",
      database: "pjt_sinapse"
    });

    const [result] = await conn.execute(
      "UPDATE CTRCS_DO_DIA SET STATUS = 1, IMAGEM_PALLET = ? WHERE CTRC = ?",
      [imagem_base64, ctrc]
    );

    await conn.end();
    res.json({ sucesso: true });

  } catch (err) {
    console.error("❌ Erro no update:", err);
    res.status(500).json({ sucesso: false, erro: err.message });
  }
});

// Rota GET: api/api_ctrcs.php
app.get("/api/:endpoint", (req, res) => {
  const phpFile = path.join(__dirname, "api", `${req.params.endpoint}.php`);
  exec(`"${PHP_PATH}" "${phpFile}"`, (err, stdout, stderr) => {
    if (err || stderr) {
      console.error("❌ Erro ao executar GET PHP:", stderr || err.message);
      return res.status(500).send(stderr || err.message);
    }
    res.setHeader("Content-Type", "application/json");
    res.send(stdout);
  });
});

// Rota POST genérica (mantida para compatibilidade com outras chamadas PHP)
app.post("/api/:endpoint", (req, res) => {
  const phpFile = path.join(__dirname, "api", `${req.params.endpoint}.php`);
  const postData = new URLSearchParams(req.body).toString();

  exec(`"${PHP_PATH}" "${phpFile}" "${postData}"`, (err, stdout, stderr) => {
    if (err || stderr) {
      console.error("❌ Erro ao executar POST PHP:", stderr || err.message);
      return res.status(500).send(stderr || err.message);
    }

    res.setHeader("Content-Type", "application/json");
    res.send(stdout);
  });
});

// Rota de login
app.post('/login', async (req, res) => {
  const { dominio, cpf, usuario, senha } = req.body;

  if (!dominio || !cpf || !usuario || !senha) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
  }

  const data = new URLSearchParams({
    act: 'L',
    f1: dominio,
    f2: cpf,
    f3: usuario,
    f4: senha,
    f6: 'TRUE',
    backimg: 'ati00.jpg?dummy=241009',
    dummy: '1728478742540',
  });

  try {
    const response = await axios.post('https://sistema.ssw.inf.br/bin/ssw0422', data.toString(), {
      headers: {
        'Accept': '/',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Origin': 'https://sistema.ssw.inf.br',
        'Referer': 'https://sistema.ssw.inf.br/bin/ssw0422',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
      },
      withCredentials: true,
    });

    const setCookieHeader = response.headers['set-cookie'];
    const tokenCookie = setCookieHeader.find(cookie => cookie.startsWith('token='));
    const chaveCookie = setCookieHeader.find(cookie => cookie.startsWith('chave='));

    if (!tokenCookie || !chaveCookie) {
      throw new Error('Não foram encontrados os cookies necessários.');
    }

    const token = tokenCookie.split(';')[0].split('=')[1];
    const chave = chaveCookie.split(';')[0].split('=')[1];

    function getTimeUntil23() {
      const now = new Date();
      const endOfDay = new Date(now);
      endOfDay.setHours(23, 0, 0, 0);
      return Math.floor((endOfDay - now) / 1000);
    }

    const tokenjwt = jwt.sign({}, SECRET, { expiresIn: getTimeUntil23() });

    res.json({
      tokenjwt,
      token,
      chave,
      cookies: setCookieHeader
    });

  } catch (error) {
    console.error('Erro ao fazer login e obter o token:', error);
    res.status(500).json({ error: 'Erro ao processar o login', details: error.message });
  }
});

// Início do servidor
app.listen(PORT, () => {
  console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
});
