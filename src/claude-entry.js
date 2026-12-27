// Cliente oficial de Anthropic empaquetado para la app (la API key vive solo en el teléfono).
import Anthropic from '@anthropic-ai/sdk';
window.makeClaude = (apiKey) => new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2, timeout: 120000 });
