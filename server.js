require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// --- DATABÁZE (SQLite místo Accessu kvůli Linuxu na Renderu) ---
const db = new sqlite3.Database('./users.db', (err) => {
    if (err) console.error(err.message);
    console.log('Připojeno k SQLite databázi.');
});

// Vytvoření tabulky uživatelů, pokud neexistuje
db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
)`);

// --- LOGIN SYSTÉM ---

// Registrace
app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10); // Šifrování hesla
        db.run(`INSERT INTO users (username, password) VALUES (?, ?)`, [username, hashedPassword], function(err) {
            if (err) {
                return res.status(400).json({ error: "Uživatel již existuje." });
            }
            res.json({ message: "Registrace úspěšná" });
        });
    } catch (e) {
        res.status(500).json({ error: "Chyba serveru" });
    }
});

// Přihlášení
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ?`, [username], async (err, user) => {
        if (err || !user) return res.status(400).json({ error: "Uživatel nenalezen" });
        
        const match = await bcrypt.compare(password, user.password); // Ověření šifrovaného hesla
        if (match) {
            res.json({ success: true, username: user.username });
        } else {
            res.status(400).json({ error: "Špatné heslo" });
        }
    });
});

// --- AI CHAT PROXY ---
// Toto volá AI API ze serveru, aby klient neviděl váš API klíč.
app.post('/api/chat', async (req, res) => {
    const { message, model } = req.body;
    const apiKey = process.env.AI_API_KEY; // Načte klíč z prostředí

    // Zde předpokládám strukturu OpenAI API (funguje pro většinu moderních API)
    // Pokud je váš klíč pro jinou službu, upravte URL níže.
    const apiUrl = 'https://api.openai.com/v1/chat/completions'; 

    try {
        // Dynamický import node-fetch
        const fetch = (await import('node-fetch')).default;
        
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model, // např. "gpt-3.5-turbo" nebo model z vašeho výběru
                messages: [{ role: "user", content: message }]
            })
        });

        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message);
        }

        // Vrací odpověď zpět na frontend
        res.json({ reply: data.choices[0].message.content });

    } catch (error) {
        console.error("AI Error:", error);
        res.status(500).json({ error: "Chyba při komunikaci s AI: " + error.message });
    }
});

app.listen(port, () => {
    console.log(`Server běží na portu ${port}`);
});