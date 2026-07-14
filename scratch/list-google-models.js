import { MODEL_MAPPINGS } from '../server/config/fallbackMatrix.js';

async function listModels() {
  const key = process.env.GOOGLE_SUPERVISOR_KEY || MODEL_MAPPINGS.SUPERVISOR.primary.key;
  if (!key) {
    console.error("No Google Supervisor Key found!");
    return;
  }
  
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    console.log("Available Google models:");
    if (data.models) {
      data.models.forEach(m => {
        console.log(`- ${m.name} (${m.displayName})`);
      });
    } else {
      console.log(JSON.stringify(data, null, 2));
    }
  } catch (err) {
    console.error("Failed to query models:", err.message);
  }
}

listModels();
