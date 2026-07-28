require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
const { networkInterfaces } = require('os');
const router = require('./routes/routes');

const app = express();
const server = http.createServer(app);

// Função para obter os endereços IP locais para log
const getLocalIpAddresses = () => {
  const nets = networkInterfaces();
  const results = {};

  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        if (!results[name]) {
          results[name] = [];
        }
        results[name].push(net.address);
      }
    }
  }
  return results;
};

// Configuração do Socket.IO
const io = require('socket.io')(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["*"],
    credentials: true
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
  connectTimeout: 30000,
  allowEIO3: true,
  serveClient: false
});

// Registrar instância global do Socket.IO
global.io = io;

// Configuração de Middlewares do Express
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true,
  preflightContinue: false,
  optionsSuccessStatus: 204
}));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Servir arquivos estáticos (upload de imagens)
const imagensPath = path.join(__dirname, 'imagens');
app.use('/imagens', express.static(imagensPath, {
  setHeaders: (res) => {
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    res.set('Access-Control-Allow-Origin', '*');
  }
}));

// Middleware de Logging de Requisições
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Registrar Rotas da Aplicação
app.use('/', router);

// Rota de Health Check / Status
app.get('/api/server-status', (req, res) => {
  const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    socketConnections: Object.keys(io.sockets.sockets).length,
    clientIp: clientIp
  });
});

// Eventos de Conexão Socket.IO
io.on('connection', (socket) => {
  console.log('Novo cliente conectado via Socket.IO:', socket.id);

  socket.emit('welcome', { 
    message: 'Conectado ao servidor SGE 2.0 com sucesso!', 
    time: new Date().toISOString() 
  });
  
  socket.broadcast.emit('client_connected', { 
    id: socket.id, 
    time: new Date().toISOString() 
  });

  socket.on('disconnect', (reason) => {
    console.log(`Cliente desconectado (${socket.id}): ${reason}`);
    socket.broadcast.emit('client_disconnected', { id: socket.id, reason, time: new Date().toISOString() });
  });

  socket.on('ping_server', (data) => {
    socket.emit('pong_server', { 
      receivedAt: new Date().toISOString(),
      clientTimestamp: data?.timestamp,
      message: 'Pong do servidor SGE!' 
    });
  });
});

// Middleware Global de Tratamento de Erros
app.use((err, req, res, next) => {
  console.error('Erro não tratado na requisição:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Erro interno no servidor',
    timestamp: new Date().toISOString()
  });
});

// Inicialização do Servidor HTTP + Socket.IO
const PORT = process.env.PORT || 8687;
const HOST = '0.0.0.0';

if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  server.listen(PORT, HOST, () => {
    const addressInfo = server.address();
    const localIps = getLocalIpAddresses();
    
    console.log(`=======================================`);
    console.log(` SGE Fireblue Backend Iniciado`);
    console.log(` Porta: ${addressInfo.port || PORT} | IP Bind: ${addressInfo.address || HOST}`);
    console.log(` IPs locais disponíveis:`, JSON.stringify(localIps));
    console.log(` Imagens servidas em: http://localhost:${addressInfo.port || PORT}/imagens/`);
    console.log(`=======================================`);
  });
}

module.exports = app;