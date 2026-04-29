require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static('public')); // Serve seu HTML automaticamente

// Conectar ao Banco de Dados
const db = new sqlite3.Database('./database.db');

// Criar tabelas iniciais
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT,
        cpf TEXT UNIQUE,
        senha TEXT,
        tokens INTEGER DEFAULT 5
    )`);
});

// --- ROTAS DE AUTENTICAÇÃO ---

app.post('/api/register', async (req, res) => {
    const { nome, cpf, senha } = req.body;
    const hash = await bcrypt.hash(senha, 10);
    
    db.run(`INSERT INTO users (nome, cpf, senha) VALUES (?, ?, ?)`, [nome, cpf, hash], (err) => {
        if (err) return res.status(400).json({ error: "CPF já cadastrado" });
        res.json({ success: true });
    });
});

app.post('/api/login', (req, res) => {
    const { cpf, senha } = req.body;
    db.get(`SELECT * FROM users WHERE cpf = ?`, [cpf], async (err, user) => {
        if (!user || !(await bcrypt.compare(senha, user.senha))) {
            return res.status(401).json({ error: "Credenciais inválidas" });
        }
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
        res.json({ token, tokens: user.tokens, nome: user.nome });
    });
});

// --- ROTA DA IA (Onde a mágica acontece) ---

app.post('/api/generate-plan', async (req, res) => {
    const { token, promptData } = req.body; // promptData contém habilidade, tema, etc.
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 1. Verificar tokens
        db.get(`SELECT tokens FROM users WHERE id = ?`, [decoded.id], async (err, user) => {
            if (user.tokens <= 0) return res.status(402).json({ error: "Saldo insuficiente" });

            // 2. Chamar API do Gemini (Backend para Backend para não expor sua chave)
            // Aqui você usaria a biblioteca @google/generative-ai
            
            // 3. Se sucesso, descontar 1 token
            db.run(`UPDATE users SET tokens = tokens - 1 WHERE id = ?`, [decoded.id]);
            
            res.json({ plan: "Conteúdo gerado pela IA aqui..." });
        });
    } catch (err) {
        res.status(401).json({ error: "Sessão expirada" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));