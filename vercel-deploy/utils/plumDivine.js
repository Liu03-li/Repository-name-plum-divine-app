/**
 * 梅花易数核心推演逻辑 - AI大语言模型版本
 * 基于讯飞Spark Ultra-32K API生成专业的梅花易数算卦结果
 */

// 导入WebSocket库和dotenv配置
const WebSocket = require('ws');
const crypto = require('crypto');
const https = require('https');
const url = require('url');
require('dotenv').config();

/**
 * 梅花易数算卦类 - 基础版
 * 提供卦象生成和简单解析功能
 */
class PlumDivine {
  constructor(type, question, birthDate) {
    this.type = type; // 算卦类型
    this.question = question;
    this.birthDate = birthDate;
    this.hexagram = {}; // 卦象结果
  }

  // 1. 生成随机卦象（模拟梅花易数起卦）
  generateHexagram() {
    // 基于时间+用户生日生成卦象
    const now = new Date();
    const timeSeed = now.getHours() + now.getMinutes() + now.getSeconds();
    const birthSeed = this.birthDate ? this.birthDate.split('-').reduce((a, b) => +a + +b, 0) : 0;
    const totalSeed = timeSeed + birthSeed;

    // 生成上卦（0-7：乾、兑、离、震、巽、坎、艮、坤）
    const upperGua = totalSeed % 8;
    // 生成下卦
    const lowerGua = (totalSeed + 1) % 8;
    // 生成变爻（0-6：无变爻到第6变爻）
    const changeLine = totalSeed % 7;

    this.hexagram = {
      upper: this.getGuaName(upperGua),
      lower: this.getGuaName(lowerGua),
      changeLine: changeLine === 0 ? null : changeLine,
      fullName: `${this.getGuaName(upperGua)}${this.getGuaName(lowerGua)}卦`
    };
    return this.hexagram;
  }

  // 2. 根据卦象解析算卦结果
  analyzeResult() {
    const { fullName, changeLine } = this.hexagram;
    let result = '';

    // 按类型生成结果
    switch (this.type) {
      case 'fortune': // 财运
        result = `【${fullName}】\n\n推演结果：近期财运${changeLine ? '有波动，需谨慎投资' : '平稳，适合小额理财'}。\n建议：${this.question.includes('本月') ? '本月下旬可能有额外收入' : '季度内避免高风险项目'}，守正出奇为上。`;
        break;
      case 'love': // 情感
        result = `【${fullName}】\n\n推演结果：情感运势${changeLine ? '有转折，需主动沟通' : '顺畅，关系稳定升温'}。\n建议：${this.question.includes('复合') ? '近期有复合契机，可适度表达心意' : '多关注对方需求，避免过度猜忌'}。`;
        break;
      case 'find': // 实物找回
        result = `【${fullName}】\n\n推演结果：失物${changeLine ? '在东北方向，可能被遮挡' : '在近期去过的室内场所（如办公室、卧室）'}。\n建议：${this.question.includes('钥匙') ? '重点检查抽屉、包包内侧' : '回忆最后一次使用场景，3日内找回概率较高'}。`;
        break;
      default:
        result = `【${fullName}】\n\n推演结果：根据梅花易数推算，当前运势${changeLine ? '有变化，需做好准备' : '平稳发展，宜守不宜进'}。\n建议：保持平常心，积极面对生活中的各种挑战。`;
    }

    return result;
  }

  // 辅助：根据卦数获取卦名
  getGuaName(num) {
    const guaList = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];
    return guaList[num];
  }

  // 对外暴露：完整算卦流程
  startDivine() {
    this.generateHexagram();
    return this.analyzeResult();
  }
}

/**
 * AI智能算卦类
 * 使用讯飞Spark Ultra-32K API生成真实的梅花易数算卦结果
 */
class AIDivine {
  constructor(type, question, birthDate) {
    this.type = type;
    this.question = question;
    this.birthDate = birthDate;
    this.plumDivine = new PlumDivine(type, question, birthDate);
    
    // 讯飞API配置 - 优先使用环境变量，避免硬编码默认值覆盖配置
    this.appId = process.env.XUNFEI_APPID;
    this.apiKey = process.env.XUNFEI_API_KEY;
    this.apiSecret = process.env.XUNFEI_API_SECRET;
    this.wsUrl = process.env.XUNFEI_WS_URL;
    this.domain = process.env.XUNFEI_DOMAIN;
    this.model = process.env.XUNFEI_MODEL || 'Spark Ultra-32K';
    
    // 配置验证和日志
    this.logApiConfig();
  }
  
  // 记录API配置信息（不记录敏感信息）
  logApiConfig() {
    console.log('讯飞API配置信息:');
    console.log('  - APPID:', this.appId ? '已设置' : '未设置');
    console.log('  - API Key:', this.apiKey ? '已设置' : '未设置');
    console.log('  - API Secret:', this.apiSecret ? '已设置' : '未设置');
    console.log('  - WebSocket URL:', this.wsUrl || '未设置');
    console.log('  - Domain:', this.domain || '未设置');
    console.log('  - Model:', this.model);
    
    // 检查必要配置是否齐全
    const hasAllRequired = this.appId && this.apiKey && this.apiSecret && this.wsUrl && this.domain;
    if (!hasAllRequired) {
      console.warn('警告: 缺少必要的讯飞API配置，请检查.env文件');
    }
    
    // 检查Spark 4.0兼容性
    const isSpark4 = this.wsUrl && this.wsUrl.includes('v4.0');
    const isDomain4 = this.domain && (this.domain.includes('4.0') || this.domain.includes('4_0'));
    if (isSpark4 !== isDomain4) {
      console.warn('警告: WebSocket URL和Domain版本不匹配!');
      console.warn('  - WebSocket URL包含v4.0:', isSpark4);
      console.warn('  - Domain包含4.0:', isDomain4);
      console.warn('  请确保两者版本一致');
    }
  }

  // 生成WebSocket认证URL（带认证签名）
  generateAuthUrl() {
    if (!this.wsUrl) {
      throw new Error('WebSocket URL未配置，请检查.env文件中的XUNFEI_WS_URL');
    }
    
    const parsedUrl = url.parse(this.wsUrl);
    const host = parsedUrl.host;
    const path = parsedUrl.pathname || '/';
    
    // 生成RFC1123格式的时间戳
    const date = new Date().toUTCString();
    
    // 构建签名字符串
    const signatureOrigin = `host: ${host}\ndate: ${date}\nGET ${path} HTTP/1.1`;
    
    // 使用HMAC-SHA256算法生成签名
    const signatureSha = crypto.createHmac('sha256', this.apiSecret)
      .update(signatureOrigin)
      .digest('base64');
    
    // 构建Authorization
    const authorizationOrigin = `api_key="${this.apiKey}", algorithm="hmac-sha256", headers="host date request-line", signature="${signatureSha}"`;
    const authorization = Buffer.from(authorizationOrigin).toString('base64');
    
    // 拼接完整URL
    const authUrl = `${this.wsUrl}?authorization=${encodeURIComponent(authorization)}&date=${encodeURIComponent(date)}&host=${encodeURIComponent(host)}`;
    console.log('生成WebSocket认证URL: 已成功（不显示完整URL以保护安全）');
    return authUrl;
  }

  // 生成梅花易数算卦结果
  async generateAIResult() {
    try {
      console.log('开始AI算卦，使用讯飞模型');
      
      // 配置检查
      if (!this.appId || !this.apiKey || !this.apiSecret || !this.wsUrl || !this.domain) {
        console.warn('讯飞API配置不完整，将使用本地算法生成结果');
        return this.plumDivine.startDivine();
      }
      
      // 准备算卦类型对应的中文名称
      const typeName = {
        fortune: '财运测算',
        love: '情感测算',
        find: '实物找回'
      }[this.type] || '测算';

      // 生成基础卦象信息，用于AI参考
      const hexagram = this.plumDivine.generateHexagram();
      console.log('生成卦象:', hexagram);

      // 准备系统提示词
      const systemPrompt = `你是一位精通梅花易数的大师，请根据用户的问题和相关信息，按照传统梅花易数的起卦和解卦方法，给出专业的算卦结果。`;

      // 准备用户提示词
      const userPrompt = `用户需求：${typeName}\n用户问题：${this.question}\n${this.birthDate ? `用户出生日期：${this.birthDate}\n` : ''}\n参考卦象信息：${hexagram.fullName}，${hexagram.changeLine ? `变爻为第${hexagram.changeLine}爻` : '无变爻'}\n\n请按照以下格式给出梅花易数算卦结果：\n【卦象名称】\n\n推演结果：[根据梅花易数详细解释卦象含义，结合用户问题进行分析]\n建议：[根据卦象分析给出具体建议，帮助用户解决问题]`;
      console.log('准备调用AI，提示词长度:', userPrompt.length);

      // 调用讯飞WebSocket API
      const result = await this.callXunfeiAPI(systemPrompt, userPrompt);
      console.log('AI调用成功，生成结果长度:', result.length);
      
      return result;
    } catch (error) {
      console.error('AI算卦出错:', error.message || error);
      if (error.response) {
        console.error('AI错误状态码:', error.response.status);
        console.error('AI错误数据:', JSON.stringify(error.response.data));
      }
      
      // 优雅降级：当AI调用失败时，使用本地算卦算法生成结果
      console.log('AI调用失败，启动优雅降级，使用本地梅花易数算法');
      return this.plumDivine.startDivine(); // 使用本地算法生成基础结果
    }
  }

  // 调用讯飞WebSocket API
  async callXunfeiAPI(systemPrompt, userPrompt) {
    return new Promise((resolve, reject) => {
      // 生成认证URL
      try {
        const authUrl = this.generateAuthUrl();
        
        // 创建WebSocket连接
        const ws = new WebSocket(authUrl);
        
        // 增加超时时间到60秒
        const timeout = setTimeout(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.close();
          }
          reject(new Error('讯飞API调用超时（60秒）'));
        }, 60000);

        let fullResult = '';
        let isFinal = false;

        ws.on('open', () => {
          console.log('讯飞WebSocket连接已建立');
          
          // 根据不同的模型版本选择不同的请求格式
          const isSpark4 = this.wsUrl.includes('v4.0');
          let requestData;
          
          if (isSpark4) {
            // Spark 4.0模型请求格式
            console.log('检测到Spark 4.0模型，使用v4.0 API格式');
            requestData = {
              header: {
                app_id: this.appId,
                uid: 'user_' + Date.now()
              },
              parameter: {
                chat: {
                  domain: this.domain,
                  temperature: 0.8,
                  max_tokens: 2048
                }
              },
              payload: {
                message: {
                  text: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                  ]
                }
              }
            };
          } else {
            // 标准模型请求格式
            console.log('使用标准API格式');
            requestData = {
              header: {
                app_id: this.appId,
                uid: 'user_' + Date.now()
              },
              parameter: {
                chat: {
                  domain: this.domain,
                  temperature: 0.8,
                  max_tokens: 2048
                }
              },
              payload: {
                message: {
                  text: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                  ]
                }
              }
            };
          }
          
          ws.send(JSON.stringify(requestData));
          console.log('已发送AI请求数据');
        });

        ws.on('message', (data) => {
          try {
            const response = JSON.parse(data.toString());
            
            // 详细日志
            console.log('收到AI响应，状态码:', response.header?.status || '未知');
            
            // 处理返回的文本
            if (response.payload && response.payload.choices && response.payload.choices.text) {
              response.payload.choices.text.forEach(item => {
                if (item.content) {
                  fullResult += item.content;
                }
              });
            }
            
            // 检查是否完成
            if (response.header && response.header.status === 2) {
              isFinal = true;
              clearTimeout(timeout);
              ws.close();
              resolve(fullResult.trim());
            }
            // 检查错误状态
            else if (response.header && response.header.status !== 0) {
              clearTimeout(timeout);
              reject(new Error(`讯飞API返回错误状态码: ${response.header.status}`));
            }
          } catch (error) {
            console.error('解析响应数据出错:', error);
          }
        });

        ws.on('error', (error) => {
          clearTimeout(timeout);
          console.error('WebSocket连接错误详细信息:', error);
          reject(new Error('讯飞WebSocket连接错误: ' + (error.message || error)));
        });

        ws.on('close', (code, reason) => {
          clearTimeout(timeout);
          console.log('WebSocket连接已关闭，代码:', code, '原因:', reason.toString());
          if (!isFinal) {
            reject(new Error('讯飞WebSocket连接意外关闭'));
          }
        });
      } catch (error) {
        clearTimeout(timeout);
        reject(error);
      }
    });
  }

  // 对外暴露：AI算卦流程
  async startDivine() {
    return await this.generateAIResult();
  }
}

module.exports = { PlumDivine, AIDivine };