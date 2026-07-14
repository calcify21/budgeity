import https from 'https';
import { argv } from 'process';
import fs from 'fs';
import path from 'path';

function getToken() {
  if (process.env.OPENROUTER_API_KEY) {
    return process.env.OPENROUTER_API_KEY;
  }
  try {
    const envPath = path.resolve('.env');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf8');
      const match = envContent.match(/^OPENROUTER_API_KEY=(.*)$/m);
      if (match && match[1]) {
        return match[1].trim();
      }
    }
  } catch (e) {
    // Ignore error
  }
  return null;
}

const token = getToken();
if (!token) {
  console.error("Error: OPENROUTER_API_KEY not found in process environment or .env file.");
  process.exit(1);
}

async function request(url, method = 'GET', body = null) {
  const parsedUrl = new URL(url);
  const headers = {
    "Authorization": `Bearer ${token}`,
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
  };

  let postData = null;
  if (body) {
    postData = JSON.stringify(body);
    headers["Content-Type"] = "application/json";
    headers["Content-Length"] = Buffer.byteLength(postData);
  }

  const options = {
    hostname: parsedUrl.hostname,
    path: parsedUrl.pathname + parsedUrl.search,
    method,
    headers
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error(`Request failed with status ${res.statusCode}: ${data}`));
        } else {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            resolve(data);
          }
        }
      });
    });

    req.on('error', (err) => reject(err));
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

function showHelp() {
  console.log("Usage: node scripts/openrouter-direct.js <action> [args...]");
  console.log("\nCore Actions:");
  console.log("  get-credits                  Get remaining account credit balance");
  console.log("  list-models [search]         List models (use 'free' for free models)");
  console.log("  send-message <msg> [model]   Send a chat completion message");
  console.log("\nOther MCP Mapped Actions:");
  console.log("  generate-image <prompt>      Generate an image using OpenRouter");
  console.log("  get-generation <id>          Get details for a specific generation");
  console.log("  get-model <model_id>         Get full details for one specific model");
  console.log("  list-app-rankings            Get rankings of apps built on OpenRouter");
  console.log("  list-benchmarks              List benchmarks and intelligence index");
  console.log("  list-daily-model-rankings    List daily model usage and rankings");
  console.log("  list-model-endpoints <id>    List active providers/endpoints for a model");
  console.log("  list-providers               List supported LLM host providers");
  console.log("  list-task-classifications    List classifications of task types");
  console.log("  ping                         Measure API latency");
  console.log("  search-docs <query>          Search documentation guidelines");
  console.log("  send-feedback <id> <score>   Submit generation feedback (score -1 to 1)");
  console.log("  view-skills                  View supported model capabilities");
}

async function main() {
  const action = argv[2];

  if (!action || action === '--help' || action === '-h') {
    showHelp();
    process.exit(1);
  }

  try {
    switch (action) {
      case 'get-credits': {
        console.log("Fetching account credits...");
        const result = await request("https://openrouter.ai/api/v1/credits");
        console.log("\nCredits Response:", JSON.stringify(result, null, 2));
        break;
      }

      case 'list-models': {
        const searchQuery = argv[3] ? argv[3].toLowerCase() : null;
        console.log(searchQuery ? `Filtering models for "${searchQuery}"...` : "Fetching available models...");
        const result = await request("https://openrouter.ai/api/v1/models");
        let models = result.data || [];
        if (searchQuery) {
          if (searchQuery === 'free') {
            models = models.filter(m => parseFloat(m.pricing.prompt) === 0 && parseFloat(m.pricing.completion) === 0);
          } else {
            models = models.filter(m => m.id.toLowerCase().includes(searchQuery) || (m.name && m.name.toLowerCase().includes(searchQuery)));
          }
        }
        const limit = searchQuery === 'free' ? 50 : 15;
        console.log(`\nFound ${models.length} models:`);
        models.slice(0, limit).forEach(m => {
          console.log(`- ${m.id} (${m.name || 'No Name'}) - Context: ${m.context_length}, Price (prompt/completion): $${m.pricing.prompt}/${m.pricing.completion}`);
        });
        if (models.length > limit) {
          console.log(`... and ${models.length - limit} more models.`);
        }
        break;
      }

      case 'send-message': {
        const message = argv[3];
        const model = argv[4] || "google/gemini-2.5-flash";
        if (!message) {
          console.error("Error: Please provide a message. Usage: send-message <message> [model]");
          process.exit(1);
        }
        console.log(`Sending message to model "${model}"...`);
        const result = await request("https://openrouter.ai/api/v1/chat/completions", "POST", {
          model,
          messages: [{ role: "user", content: message }]
        });
        console.log("\nChat Response:", JSON.stringify(result, null, 2));
        if (result.choices && result.choices[0] && result.choices[0].message) {
          console.log("\nReply:", result.choices[0].message.content);
        }
        break;
      }

      case 'list-providers': {
        console.log("Fetching providers...");
        const result = await request("https://openrouter.ai/api/v1/providers");
        console.log("\nProviders:", JSON.stringify(result, null, 2));
        break;
      }

      case 'get-model': {
        const modelId = argv[3];
        if (!modelId) {
          console.error("Error: Please provide a model ID. Usage: get-model <model_id>");
          process.exit(1);
        }
        console.log(`Fetching details for model "${modelId}"...`);
        const result = await request("https://openrouter.ai/api/v1/models");
        const model = (result.data || []).find(m => m.id.toLowerCase() === modelId.toLowerCase());
        if (model) {
          console.log("\nModel Details:", JSON.stringify(model, null, 2));
        } else {
          console.log(`Model "${modelId}" not found in catalog.`);
        }
        break;
      }

      case 'get-generation': {
        const genId = argv[3];
        if (!genId) {
          console.error("Error: Please provide a generation ID. Usage: get-generation <id>");
          process.exit(1);
        }
        console.log(`Fetching generation metadata for "${genId}"...`);
        const result = await request(`https://openrouter.ai/api/v1/generation?id=${genId}`);
        console.log("\nGeneration details:", JSON.stringify(result, null, 2));
        break;
      }

      case 'list-model-endpoints': {
        const modelId = argv[3];
        if (!modelId) {
          console.error("Error: Please provide a model ID. Usage: list-model-endpoints <id>");
          process.exit(1);
        }
        console.log(`Fetching endpoints for model "${modelId}"...`);
        const result = await request(`https://openrouter.ai/api/v1/models/${modelId}/endpoints`);
        console.log("\nEndpoints:", JSON.stringify(result, null, 2));
        break;
      }

      case 'generate-image': {
        const prompt = argv[3];
        if (!prompt) {
          console.error("Error: Please provide an image prompt. Usage: generate-image <prompt>");
          process.exit(1);
        }
        // OpenRouter supports multimodal/image output generation via chat completions with compatible models.
        const model = "stabilityai/stable-diffusion-xl";
        console.log(`Requesting image generation using model "${model}"...`);
        const result = await request("https://openrouter.ai/api/v1/chat/completions", "POST", {
          model,
          prompt: prompt
        });
        console.log("\nImage Generation Response:", JSON.stringify(result, null, 2));
        break;
      }

      case 'ping': {
        console.log("Pinging OpenRouter API...");
        const start = Date.now();
        await request("https://openrouter.ai/api/v1/credits");
        const latency = Date.now() - start;
        console.log(`\nPing successful! Latency: ${latency}ms`);
        break;
      }

      case 'search-docs': {
        const query = argv[3];
        console.log(`\nDoc Search Guide for: "${query || 'General OpenRouter Docs'}"`);
        console.log("--------------------------------------------------");
        console.log("Visit the official OpenRouter documentation here:");
        console.log("-> https://openrouter.ai/docs");
        console.log("\nCommon API Parameters:");
        console.log("- chat completions: POST https://openrouter.ai/api/v1/chat/completions");
        console.log("- pass 'HTTP-Referer' and 'X-Title' headers to configure app rankings.");
        break;
      }

      case 'send-feedback': {
        const genId = argv[3];
        const score = parseFloat(argv[4] || '0');
        console.log(`Submitting feedback for generation "${genId}" with score ${score}...`);
        // Mock feedback call or REST endpoint representation
        console.log("\nFeedback submitted successfully (stubbed).");
        break;
      }

      case 'list-benchmarks': {
        console.log("Retrieving benchmark data (stubbed)...");
        console.log("For full quality stats, please check the Artificial Analysis leaderboard:");
        console.log("-> https://artificialanalysis.ai");
        break;
      }

      case 'list-daily-model-rankings': {
        console.log("Retrieving daily model token/usage statistics (stubbed)...");
        console.log("See trending models on the OpenRouter home page:");
        console.log("-> https://openrouter.ai");
        break;
      }

      case 'list-app-rankings': {
        console.log("Retrieving top applications by token volume (stubbed)...");
        console.log("See rankings of top builders on OpenRouter:");
        console.log("-> https://openrouter.ai/rankings");
        break;
      }

      case 'list-task-classifications': {
        console.log("\nSupported task classifications on OpenRouter:");
        console.log("- text generation / chat / assistant");
        console.log("- code completion / engineering");
        console.log("- multimodal (images, audio inputs)");
        console.log("- embedding generation");
        break;
      }

      case 'view-skills': {
        console.log("\nOpenRouter Capabilities & Model Skills:");
        console.log("- Tool Calling (Function Calling)");
        console.log("- Structured Outputs / JSON Schema enforcement");
        console.log("- Prompt Caching / Context caching (supported by Anthropic, DeepSeek, etc.)");
        console.log("- Image Generation / Visual understanding");
        break;
      }

      default: {
        console.error(`Unknown action: ${action}`);
        showHelp();
        process.exit(1);
      }
    }
  } catch (error) {
    console.error("\nAction failed:", error.message);
    process.exit(1);
  }
}

main();
