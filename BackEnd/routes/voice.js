import express from 'express';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import AipSpeechSDK from 'baidu-aip';
import fs from 'fs';
import axios from 'axios';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 百度语音API配置
const APP_ID = '122632144';
const API_KEY = 'pmQt37LI484IVp6BVWrkO6yT';
const SECRET_KEY = 'B3hvQjB4c0rruenuZwr3SZkBLwSHa7ua';

// DeepSeek API配置
const DEEPSEEK_API_KEY = 'sk-c9e23d3a70f94239afca8d726a14222e';
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

// 创建百度语音客户端
const AipSpeech = AipSpeechSDK.speech;
const client = new AipSpeech(APP_ID, API_KEY, SECRET_KEY);

// 配置音频文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, join(__dirname, '..', 'uploads', 'audio'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage });

/**
 * 语音转文字接口（百度语音识别）
 */
router.post('/speech-to-text', upload.single('audio'), async (req, res) => {
  try {
    const audioFile = req.file;

    if (!audioFile) {
      return res.status(400).json({
        success: false,
        error: '未上传音频文件'
      });
    }

    // 读取音频文件
    const audioData = fs.readFileSync(audioFile.path);
    const audioBase64 = audioData.toString('base64');

    // 调用百度语音识别API
    // 使用 wav 格式，采样率 16000
    const result = await client.recognize(audioBase64, 'wav', 16000, {
      dev_pid: 1537, // 普通话(支持简单的英文识别)
    });

    if (result.err_no === 0) {
      res.json({
        success: true,
        data: {
          text: result.result[0],
          audioPath: `/uploads/audio/${audioFile.filename}`
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: `语音识别失败: ${result.err_msg || result.err_no}`
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 文字转语音接口（百度语音合成）
 * 支持多种语音和语言
 */
router.post('/text-to-speech', async (req, res) => {
  try {
    const { text, voice = 0, speed = 5, pitch = 5, volume = 5, language = 'zh' } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: '缺少文本参数'
      });
    }

    // 百度语音合成参数
    // per: 发音人选择
    // 0-普通女声（中文） 1-普通男声（中文） 3-情感合成-度逍遥（中文男声）
    // 4-情感合成-度丫丫（中文女声） 5-度小娇（中文女声） 103-情感合成-度米朵（中文女童声）
    // 106-情感合成-度博文（中文男声） 110-情感合成-度小童（中文男童声）
    // 111-情感合成-度小萌（中文女声） 118-情感合成-度小鹿（中文女声）

    const options = {
      spd: speed, // 语速，取值0-15，默认为5中语速
      pit: pitch, // 音调，取值0-15，默认为5中语调
      vol: volume, // 音量，取值0-15，默认为5中音量
      per: voice // 发音人选择
    };

    // 调用百度语音合成API
    const result = await client.text2audio(text, options);

    if (result.data) {
      // 保存音频文件
      const audioFileName = `tts-${Date.now()}.mp3`;
      const audioPath = join(__dirname, '..', 'uploads', 'audio', audioFileName);
      fs.writeFileSync(audioPath, result.data);

      res.json({
        success: true,
        data: {
          text,
          audioUrl: `/uploads/audio/${audioFileName}`,
          voice,
          language
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: '语音合成失败'
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DeepSeek AI对话接口
 * 用于生成景点介绍和智能搜索
 */
router.post('/chat', async (req, res) => {
  try {
    const { message, context = [], systemPrompt } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: '缺少消息参数'
      });
    }

    // 构建消息数组
    const messages = [];

    // 添加系统提示（如果有）
    if (systemPrompt) {
      messages.push({
        role: 'system',
        content: systemPrompt
      });
    }

    // 添加历史对话
    if (context && context.length > 0) {
      messages.push(...context);
    }

    // 添加当前消息
    messages.push({
      role: 'user',
      content: message
    });

    // 调用DeepSeek API
    const response = await axios.post(
      DEEPSEEK_API_URL,
      {
        model: 'deepseek-chat',
        messages: messages,
        temperature: 0.7,
        max_tokens: 2000
      },
      {
        headers: {
          'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const reply = response.data.choices[0].message.content;

    res.json({
      success: true,
      data: {
        reply: reply,
        usage: response.data.usage
      }
    });
  } catch (error) {
    console.error('DeepSeek API错误:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.error?.message || error.message
    });
  }
});

/**
 * 生成景点介绍（使用DeepSeek）
 */
router.post('/generate-attraction-intro', async (req, res) => {
  try {
    const { attractionName, description, useAI = true } = req.body;

    if (!attractionName) {
      return res.status(400).json({
        success: false,
        error: '缺少景点名称'
      });
    }

    let introText = '';

    if (useAI) {
      // 使用DeepSeek生成精致的介绍
      const prompt = `请为校园景点"${attractionName}"生成一段生动、有趣的语音导览介绍。
要求：
1. 语言亲切自然，适合语音播报
2. 突出景点特色和历史文化
3. 控制在150字以内
4. 不要使用标题和序号
${description ? `\n景点基本信息：${description}` : ''}`;

      const response = await axios.post(
        DEEPSEEK_API_URL,
        {
          model: 'deepseek-chat',
          messages: [
            {
              role: 'system',
              content: '你是一位专业的校园导游，擅长用生动有趣的语言介绍景点。'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.8,
          max_tokens: 500
        },
        {
          headers: {
            'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      introText = response.data.choices[0].message.content.trim();
    } else {
      // 使用简单的模板
      introText = description || `欢迎来到${attractionName}，这里是校园的重要景点之一。`;
    }

    res.json({
      success: true,
      data: {
        text: introText,
        useAI: useAI
      }
    });
  } catch (error) {
    console.error('生成介绍失败:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.error?.message || error.message
    });
  }
});

export default router;
