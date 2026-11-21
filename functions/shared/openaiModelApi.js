'use strict';

const { generateMetaModelResponse } = require('./metaModelApi');

const OPENAI_API_BASE_URL = process.env.OPENAI_API_BASE_URL || 'https://api.openai.com/v1';
const OPENAI_DIAGNOSTIC_MODEL = process.env.OPENAI_DIAGNOSTIC_MODEL || 'gpt-6.2-sol';

const generateOpenAiModelResponse = (options = {}) => generateMetaModelResponse({
  ...options,
  baseUrl: options.baseUrl || OPENAI_API_BASE_URL,
  model: options.model || OPENAI_DIAGNOSTIC_MODEL,
  // Existing farm tools intentionally accept omitted optional arguments.
  tools: options.tools?.map(tool => tool.type === 'function' ? { strict: false, ...tool } : tool),
});

module.exports = {
  OPENAI_API_BASE_URL,
  OPENAI_DIAGNOSTIC_MODEL,
  generateOpenAiModelResponse,
};
