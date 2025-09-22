const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
const configPath = path.resolve(__dirname, '../config/db');
const routesPath = path.resolve(__dirname, '../routes/divineRoute');
const connectDB = require(configPath);
const divineRoute = require(routesPath);
require('dotenv').config();

// 连接数据库
connectDB();

const app = express();
const port = process.env.PORT || 3000;

// 中间件
app.use(cors()); // 解决跨域（小程序调用后端需开启）
app.use(express.json()); // 解析JSON请求

// 接口限流（防止滥用，如1分钟最多10次请求）
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: '请求过于频繁，请1分钟后再试'
});
app.use('/api', limiter);

// 路由注册（所有接口前缀为/api）
app.use('/api', divineRoute);

// 健康检查接口
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 启动服务
app.listen(port, () => {
  console.log(`后端服务启动成功，端口：${port}`);
});