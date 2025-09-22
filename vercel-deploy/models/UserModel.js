const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  openId: { type: String, required: true, unique: true }, // 用户唯一标识（小程序OpenID）
  userName: { type: String }, // 用户名
  avatarUrl: { type: String }, // 用户头像
  freeCount: { type: Number, default: 1 }, // 剩余免费次数
  lastResetDate: { type: String, default: new Date().toLocaleDateString() }, // 上次重置次数日期
  divineRecords: [{
    type: { type: String, enum: ['fortune', 'love', 'find'] }, // 算卦类型
    question: { type: String }, // 算卦问题
    result: { type: String }, // 算卦结果
    createTime: { type: String, default: new Date().toLocaleString() } // 算卦时间
  }]
});

module.exports = mongoose.model('User', userSchema);
