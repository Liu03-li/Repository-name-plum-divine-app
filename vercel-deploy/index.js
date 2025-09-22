// 简化版后端服务入口文件
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const http = require('http');
const https = require('https');
const crypto = require('crypto');
require('dotenv').config({
  path: '.env'
});

// 设置全局证书验证选项
process.env.NODE_TLS_REJECT_UNAUTHORIZED = process.env.NODE_ENV === 'development' ? '0' : '1';

// 安全域名白名单 - 微信小程序发布必须配置真实域名
const ALLOWED_DOMAINS = process.env.ALLOWED_DOMAINS ? 
  process.env.ALLOWED_DOMAINS.split(',').map(domain => domain.trim()) : 
  ['your-domain.com']; // 替换为您的真实域名

// 业务域名配置 - 微信小程序发布必须配置真实域名
const WEB_VIEW_DOMAINS = process.env.WEB_VIEW_DOMAINS ? 
  process.env.WEB_VIEW_DOMAINS.split(',').map(domain => domain.trim()) : 
  ['your-domain.com']; // 替换为您的真实域名

// 域名验证函数
function validateDomain(domain) {
  if (!domain) return false;
  
  // 移除协议和路径
  let cleanDomain = domain.replace(/^https?:\/\//, '').split('/')[0];
  
  // 检查是否在白名单中
  return ALLOWED_DOMAINS.some(allowedDomain => {
    // 支持通配符域名，如 *.example.com
    if (allowedDomain.startsWith('*.')) {
      const domainPart = allowedDomain.substring(2);
      return cleanDomain.endsWith(domainPart) || cleanDomain === domainPart;
    }
    return cleanDomain === allowedDomain;
  });
}

// 业务域名验证函数
function validateWebViewDomain(domain) {
  if (!domain) return false;
  
  // 移除协议和路径
  let cleanDomain = domain.replace(/^https?:\/\//, '').split('/')[0];
  
  // 检查是否在业务域名白名单中
  return WEB_VIEW_DOMAINS.some(allowedDomain => {
    if (allowedDomain.startsWith('*.')) {
      const domainPart = allowedDomain.substring(2);
      return cleanDomain.endsWith(domainPart) || cleanDomain === domainPart;
    }
    return cleanDomain === allowedDomain;
  });
}

// 导入配置
const dbConfig = require('./config/db');
const connectDB = dbConfig;
const getMongoDBStatus = dbConfig.getMongoDBStatus || function() { return { connected: false, uri: '未设置' }; }
const httpsConfig = require('./config/https');

// 增强版HTTPS配置，添加TLS版本和证书验证
function getEnhancedHttpsOptions() {
  const basicOptions = httpsConfig.getHttpsOptions();
  if (!basicOptions) return null;
  
  // 添加TLS配置
  return {
    ...basicOptions,
    minVersion: 'TLSv1.2', // 强制使用TLS 1.2及以上版本
    maxVersion: 'TLSv1.3', // 支持TLS 1.3
    honorCipherOrder: true,
    ciphers: 'ECDHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384',
    requestCert: process.env.NODE_ENV === 'production',
    rejectUnauthorized: process.env.NODE_ENV === 'production'
  };
}

// 创建应用实例
const app = express();
const port = process.env.PORT || 3000;
const httpsPort = process.env.HTTPS_PORT || 3443;

// 设置HTTP严格传输安全(HSTS)
app.use((req, res, next) => {
  if (req.secure || process.env.NODE_ENV === 'development') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// 域名验证中间件
app.use((req, res, next) => {
  const origin = req.headers.origin || '';
  const host = req.headers.host || '';
  
  // 开发环境跳过严格验证
  if (process.env.NODE_ENV === 'development') {
    return next();
  }
  
  // 验证来源域名
  if (origin && !validateDomain(origin)) {
    return res.status(403).json({ 
      error: '不允许的域名访问', 
      message: '工具未校验合法域名',
      validDomains: ALLOWED_DOMAINS
    });
  }
  
  // 验证主机域名
  if (!validateDomain(host)) {
    return res.status(403).json({ 
      error: '不允许的主机访问', 
      message: '工具未校验合法域名',
      validDomains: ALLOWED_DOMAINS
    });
  }
  
  next();
});

// 连接数据库 - 现在已支持跳过数据库连接
connectDB();

// 中间件 - 增强的CORS配置
app.use(cors({
  origin: function(origin, callback) {
    // 开发环境允许所有源
    if (!origin || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      // 验证域名是否在白名单中
      if (validateDomain(origin)) {
        callback(null, true);
      } else {
        callback(new Error('不允许的跨域请求：工具未校验合法域名'));
      }
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true,
  maxAge: 86400 // 预检请求缓存24小时
}));
app.use(express.json());

// 接口限流
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: '请求过于频繁，请1分钟后再试'
});
app.use('/api', limiter);

// 导入路由
const divineRoute = require('./routes/divineRoute');

// 挂载路由
app.use('/api', divineRoute);

// 增强版健康检查接口，包含MongoDB状态
app.get('/health', (req, res) => {
  const mongoStatus = getMongoDBStatus();
  
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    protocol: req.secure ? 'HTTPS' : 'HTTP',
    nodeVersion: process.version,
    // MongoDB连接状态
    database: {
      connected: mongoStatus.connected,
      uri: mongoStatus.uri,
      mode: process.env.SKIP_MONGODB === 'true' ? 'skipped (no database mode)' : 
            (mongoStatus.connected ? 'connected' : 'failed to connect')
    },
    // 服务配置信息
    config: {
      port: port,
      httpsPort: httpsPort,
      hasHttps: !!httpsConfig.checkCertificateFiles()
    },
    // 提供快速访问API信息
    api: {
      divineEndpoint: `${req.secure ? 'https' : 'http'}://${req.headers.host}/api/plum-divine`,
      requestLimit: '10 requests per minute'
    }
  });
});

// 启动HTTP服务
const httpServer = http.createServer(app);
httpServer.listen(port, () => {
  const mongoStatus = getMongoDBStatus();
  const runMode = process.env.SKIP_MONGODB === 'true' ? '无数据库模式' : '标准模式';
  
  console.log(`\n=================================================================`);
  console.log(`                      梅花易数后端服务已启动                      `);
  console.log(`=================================================================`);
  console.log(`服务模式: ${runMode}`);
  console.log(`HTTP 端口: ${port}`);
  console.log(`健康检查: http://localhost:${port}/health`);
  console.log(`MongoDB状态: ${mongoStatus.connected ? '已连接' : '未连接'}`);
  console.log(`Node.js版本: ${process.version}`);
  
  if (!mongoStatus.connected && process.env.SKIP_MONGODB !== 'true') {
    console.log(`\n[提示] MongoDB连接失败，但服务仍在运行，部分功能可能受限`);
    console.log(`[建议] 如需跳过MongoDB，可运行 start_without_mongodb.bat 脚本`);
  }
  
  console.log(`=================================================================`);
});

// HTTP服务已经在前面启动，此处不再重复启动

// 尝试启动HTTPS服务（增强版配置）
if (httpsConfig.createSslDirectory()) {
  if (httpsConfig.checkCertificateFiles()) {
    const httpsOptions = getEnhancedHttpsOptions();
    if (httpsOptions) {
      const httpsServer = https.createServer(httpsOptions, app);
      
      // 增强版TLS连接事件监听
      httpsServer.on('secureConnection', (socket) => {
        const tlsVersion = socket.getProtocol();
        const cipher = socket.getCipher();
        
        // 记录TLS连接信息（可选）
        if (process.env.DEBUG === 'true') {
          console.log(`[TLS] 连接使用 ${tlsVersion} (${cipher.name})`);
        }
        
        // 可选：拒绝旧版TLS连接
        if (tlsVersion && ['TLSv1', 'TLSv1.1'].includes(tlsVersion)) {
          console.warn(`[安全警告] 检测到旧版TLS连接: ${tlsVersion}`);
          // 在开发环境可以选择断开连接
          // socket.destroy();
        }
      });
      
      httpsServer.listen(httpsPort, () => {
        console.log(`HTTPS 端口: ${httpsPort}`);
        console.log(`HTTPS 配置: TLSv1.2+`);
        console.log(`HTTPS 健康检查: https://localhost:${httpsPort}/health`);
        console.log(`允许的域名: ${ALLOWED_DOMAINS.join(', ')}`);
        console.log(`业务域名: ${WEB_VIEW_DOMAINS.join(', ')}`);
      });
    } else {
      console.warn('HTTPS服务启动失败：无法读取证书文件');
      httpsConfig.getGenerateCertificateCommand();
    }
  } else {
    console.warn('HTTPS服务启动失败：证书文件不存在');
    console.warn('请运行 fix_https_certificate.js 生成证书');
  }
} else {
  console.warn('HTTPS服务启动失败：无法创建证书目录');
}

// 自动修复HTTP到HTTPS重定向（开发环境跳过）
if (process.env.NODE_ENV !== 'development') {
  app.use((req, res, next) => {
    if (!req.secure && req.get('x-forwarded-proto') !== 'https') {
      return res.redirect(`https://${req.get('host')}${req.originalUrl}`);
    }
    next();
  });
}

// 错误处理
process.on('uncaughtException', (err) => {
  console.error('未捕获的异常:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的Promise拒绝:', reason);
});