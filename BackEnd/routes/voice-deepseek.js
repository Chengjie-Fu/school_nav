import express from 'express';
import axios from 'axios';

const router = express.Router();

const DEEPSEEK_API_KEY = (process.env.DEEPSEEK_API_KEY || '').trim();
const DEEPSEEK_MODEL = (process.env.DEEPSEEK_MODEL || 'deepseek-chat').trim();
const DEEPSEEK_API_URL = (
  process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/v1/chat/completions'
).trim();

function isDeepSeekConfigured() {
  return Boolean(DEEPSEEK_API_KEY);
}

function getErrorMessage(error, fallback = 'DeepSeek request failed') {
  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function normalizeContext(context = []) {
  if (!Array.isArray(context)) {
    return [];
  }

  return context
    .map((item) => ({
      role: ['system', 'user', 'assistant'].includes(item?.role) ? item.role : 'user',
      content: typeof item?.content === 'string' ? item.content.trim() : ''
    }))
    .filter((item) => item.content);
}

function buildMessages({ message, context = [], systemPrompt = '' }) {
  const messages = [];

  if (systemPrompt?.trim()) {
    messages.push({
      role: 'system',
      content: systemPrompt.trim()
    });
  }

  messages.push(...normalizeContext(context));
  messages.push({
    role: 'user',
    content: message.trim()
  });

  return messages;
}

async function requestDeepSeekCompletion({
  message,
  context = [],
  systemPrompt = '',
  temperature = 0.7,
  maxTokens = 1200
}) {
  if (!isDeepSeekConfigured()) {
    throw new Error('DeepSeek service is not configured');
  }

  const response = await axios.post(
    DEEPSEEK_API_URL,
    {
      model: DEEPSEEK_MODEL,
      messages: buildMessages({ message, context, systemPrompt }),
      temperature,
      max_tokens: maxTokens
    },
    {
      headers: {
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000,
      proxy: false
    }
  );

  const reply = response.data?.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    throw new Error('DeepSeek returned an empty response');
  }

  return {
    reply,
    usage: response.data?.usage || null,
    model: response.data?.model || DEEPSEEK_MODEL
  };
}

router.get('/status', (req, res) => {
  res.json({
    success: true,
    data: {
      deepseekConfigured: isDeepSeekConfigured(),
      deepseekModel: isDeepSeekConfigured() ? DEEPSEEK_MODEL : null,
      deepseekApiUrl: DEEPSEEK_API_URL,
      features: {
        chat: isDeepSeekConfigured(),
        generateAttractionIntro: isDeepSeekConfigured()
      }
    }
  });
});

router.post('/chat', async (req, res) => {
  try {
    const { message, context = [], systemPrompt = '' } = req.body || {};

    if (!message?.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Message is required.'
      });
    }

    if (!isDeepSeekConfigured()) {
      return res.status(503).json({
        success: false,
        error: 'DeepSeek service is not configured. Please set DEEPSEEK_API_KEY in BackEnd/.env.'
      });
    }

    const result = await requestDeepSeekCompletion({
      message,
      context,
      systemPrompt,
      temperature: 0.7,
      maxTokens: 1500
    });

    return res.json({
      success: true,
      data: {
        reply: result.reply,
        usage: result.usage,
        model: result.model
      }
    });
  } catch (error) {
    console.error('DeepSeek chat failed:', getErrorMessage(error));
    return res.status(500).json({
      success: false,
      error: getErrorMessage(error, 'DeepSeek chat failed')
    });
  }
});

router.post('/generate-attraction-intro', async (req, res) => {
  try {
    const { attractionName, description, useAI = true } = req.body || {};

    if (!attractionName?.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Attraction name is required.'
      });
    }

    const safeName = attractionName.trim();
    const safeDescription = typeof description === 'string' ? description.trim() : '';
    let introText = safeDescription || `欢迎来到${safeName}，这里是校园的重要地点之一。`;
    let generatedBy = 'template';

    if (useAI && isDeepSeekConfigured()) {
      const prompt = [
        `请为校园景点“${safeName}”生成一段适合首页讲解的中文介绍。`,
        '要求：',
        '1. 语气自然、友好，适合播报',
        '2. 突出地点特色和用途',
        '3. 控制在80字以内',
        '4. 不要编造不存在的信息',
        safeDescription ? `已知信息：${safeDescription}` : '如果已知信息不足，请明确说明。'
      ].join('\n');

      const result = await requestDeepSeekCompletion({
        message: prompt,
        systemPrompt:
          '你是校园导览讲解助手，只能根据给定信息生成简短介绍，不要捏造历史或设施信息。',
        temperature: 0.6,
        maxTokens: 400
      });

      introText = result.reply;
      generatedBy = 'deepseek';
    }

    return res.json({
      success: true,
      data: {
        text: introText,
        useAI: Boolean(useAI && isDeepSeekConfigured()),
        generatedBy
      }
    });
  } catch (error) {
    console.error('Generate attraction intro failed:', getErrorMessage(error));
    return res.status(500).json({
      success: false,
      error: getErrorMessage(error, 'Generate attraction intro failed')
    });
  }
});

export default router;
