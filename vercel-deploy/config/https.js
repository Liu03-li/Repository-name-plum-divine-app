/**
 * HTTPS配置文件
 * 用于开发环境的自签名证书配置
 * 注意：生产环境应使用由可信CA颁发的证书
 */

const fs = require('fs');
const path = require('path');

// 检查SSL证书文件是否存在
function checkCertificateFiles() {
  const certPath = path.join(__dirname, '../ssl/cert.pem');
  const keyPath = path.join(__dirname, '../ssl/key.pem');
  
  try {
    return fs.existsSync(certPath) && fs.existsSync(keyPath);
  } catch (error) {
    console.error('检查SSL证书文件失败:', error);
    return false;
  }
}

// 创建SSL证书目录（如果不存在）
function createSslDirectory() {
  const sslDir = path.join(__dirname, '../ssl');
  
  try {
    if (!fs.existsSync(sslDir)) {
      fs.mkdirSync(sslDir);
      console.log('SSL证书目录已创建');
      return true;
    }
    return true;
  } catch (error) {
    console.error('创建SSL证书目录失败:', error);
    return false;
  }
}

// 生成自签名证书的命令说明
function getGenerateCertificateCommand() {
  console.log('\n为了使用HTTPS，您需要生成自签名证书。请在命令行中运行以下命令：\n');
  console.log('mkdir -p ssl && cd ssl');
  console.log('openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -days 365 -nodes\n');
  console.log('或者在Windows PowerShell中运行：\n');
  console.log('mkdir ssl -Force');
  console.log('cd ssl');
  console.log('openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -days 365 -nodes\n');
  console.log('生成证书后，重启后端服务即可使用HTTPS。\n');
}

// 获取HTTPS选项
function getHttpsOptions() {
  const certPath = path.join(__dirname, '../ssl/cert.pem');
  const keyPath = path.join(__dirname, '../ssl/key.pem');
  
  try {
    return {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath)
    };
  } catch (error) {
    console.error('读取SSL证书文件失败:', error);
    return null;
  }
}

module.exports = {
  checkCertificateFiles,
  createSslDirectory,
  getGenerateCertificateCommand,
  getHttpsOptions
};