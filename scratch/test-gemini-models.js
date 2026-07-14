import { MODEL_MAPPINGS } from '../server/config/fallbackMatrix.js';

async function testCall(model) {
  const key = process.env.GOOGLE_SUPERVISOR_KEY || MODEL_MAPPINGS.SUPERVISOR.primary.key;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Respond with exactly the word SUCCESS." }] }]
      })
    });
    const status = res.status;
    const text = await res.text();
    console.log(`Model: ${model} -> Status: ${status}`);
    if (status === 200) {
      console.log(`   Response: ${JSON.parse(text).candidates?.[0]?.content?.parts?.[0]?.text?.trim()}`);
    } else {
      console.log(`   Error: ${text}`);
    }
  } catch (err) {
    console.log(`Model: ${model} -> Failed: ${err.message}`);
  }
}

async function run() {
  const models = [
    'gemini-1.5-flash',
    'gemini-2.0-flash',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash'
  ];
  for (const m of models) {
    await testCall(m);
  }
}

run();
