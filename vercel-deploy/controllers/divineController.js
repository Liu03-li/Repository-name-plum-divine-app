// 梅花易数算卦接口 - 无需数据库版本
const { AIDivine } = require('../utils/plumDivine');

exports.getPlumDivineResult = async (req, res) => {
  try {
    const { type, question, birthDate } = req.body;
    
    // 参数验证
    if (!type || !question) {
      return res.status(400).json({
        success: false,
        message: '请选择算卦类型并输入问题'
      });
    }
    
    // 验证type是否为有效类型
    const validTypes = ['fortune', 'love', 'find'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: '无效的算卦类型'
      });
    }
    
    // 创建AI算卦实例并开始推演
    const divine = new AIDivine(type, question, birthDate);
    const result = await divine.startDivine();
    
    // 返回成功结果
    res.status(200).json({
      success: true,
      result: result,
      type: type,
      question: question
    });
  } catch (error) {
    console.error('AI算卦过程出错:', error);
    res.status(500).json({
      success: false,
      message: '算卦过程中出现错误，请稍后再试',
      error: error.message
    });
  }
};
