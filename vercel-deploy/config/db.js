require('dotenv').config();
const mongoose = require('mongoose');

// 全局变量，用于跟踪数据库连接状态
let isMongoDBConnected = false;

const connectDB = async () => {
  try {
    // 检查环境变量是否设置了SKIP_MONGODB
    if (process.env.SKIP_MONGODB === 'true') {
      console.log('MongoDB连接已跳过（SKIP_MONGODB=true）');
      return;
    }
    
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000, // 5秒超时
      autoIndex: false, // 生产环境中禁用自动索引
      family: 4 // 强制使用IPv4，避免IPv6连接问题
    });
    
    isMongoDBConnected = true;
    console.log('MongoDB数据库连接成功');
  } catch (err) {
    isMongoDBConnected = false;
    console.error('数据库连接失败：', err.message);
    console.log('应用程序将继续运行，但部分功能可能受限');
    
    // 提供更多调试信息
    if (err.message.includes('ECONNREFUSED')) {
      console.log('\n可能的解决方案：');
      console.log('1. 确保MongoDB服务已安装并启动');
      console.log('2. 如需跳过MongoDB，可设置环境变量 SKIP_MONGODB=true');
      console.log('3. 运行 fix_mongodb_connection.js 诊断工具获取更多帮助');
    }
  }
};

// 导出获取连接状态的函数
exports.getMongoDBStatus = () => {
  return {
    connected: isMongoDBConnected,
    uri: process.env.MONGO_URI || '未设置'
  };
};

// 导出备用函数，用于在无MongoDB情况下提供模拟数据
exports.getMockData = (collectionName) => {
  const mockData = {
    'users': [
      { _id: 'mock-user-1', name: '测试用户', createdAt: new Date() }
    ]
  };
  
  return mockData[collectionName] || [];
};

module.exports = connectDB;