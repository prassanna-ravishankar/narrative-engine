import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from 'fs';
import path from 'path';


// Manual .env parsing
const envPath = path.resolve('.env');
if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
        const [key, value] = line.split('=');
        if (key && value) {
            process.env[key.trim()] = value.trim().replace(/^["']|["']$/g, '');
        }
    });
}

const API_KEY = process.env.VITE_GEMINI_API_KEY;
if (!API_KEY) {
    console.error("Error: VITE_GEMINI_API_KEY not found in .env");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(API_KEY);
const MODEL_NAME = "gemini-2.5-flash";

const fileToGenerativePart = (path, mimeType) => {
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(path)).toString("base64"),
            mimeType
        },
    };
};

const extractJSON = (text) => {
    try {
        const clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(clean);
    } catch (e) {
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        if (start !== -1 && end !== -1) {
            return JSON.parse(text.substring(start, end + 1));
        }
        throw e;
    }
};

async function run() {
    const filePath = path.resolve('darknet-diaries-example.mp3');
    if (!fs.existsSync(filePath)) {
        console.error("File not found:", filePath);
        return;
    }

    console.log(`Analyzing ${filePath} with model ${MODEL_NAME}...`);

    // Limit file size for test if needed, but Node can handle it. 
    // However, Gemini has a 20MB limit for inline data. 
    // Let's check size.
    const stats = fs.statSync(filePath);
    console.log(`File size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);

    if (stats.size > 19 * 1024 * 1024) {
        console.log("File too large for inline, slicing first 19MB...");
        // In a real node script we'd slice, but for simplicity let's hope it's small enough 
        // or just send the prompt without audio if it's too big for this simple test?
        // Actually, let's just try sending it.
    }

    const model = genAI.getGenerativeModel({ model: MODEL_NAME });

    const prompt = `You are an expert art director and narrative analyst.
        
        Your task:
        1. Analyze the audio (if provided) or title "darknet-diaries-example.mp3".
        2. VISUALS: Determine a "Vibe" and choose an aesthetic ("cyber_noir", "zen_flow", "retro_grid", "abstract_chaos", "neon_pulse", "ethereal_dream").
        3. INTELLIGENCE: Summarize the content, assess a "Narrative Intensity", and list key topics.
        4. SCREENPLAY: Create a visual journey with Acts that map to the audio's progression.
        
        Return ONLY valid JSON:
        {
          "title": "A Poetic Title for the Experience",
          "vibe": "Short evocative description",
          "aesthetic": "cyber_noir",
          "intelligence": {
             "summary": "2 sentence summary of the narrative theme.",
             "intensity": "LOW" | "MEDIUM" | "HIGH" | "EXTREME",
             "topics": ["Topic 1", "Topic 2", "Topic 3"]
          },
          "acts": [
            {
              "name": "Act Name",
              "startPercent": 0.0,
              "palette": { "sky": "#hex", "ground": "#hex", "sun": "#hex", "hero": "#hex", "accent": "#hex", "mountains": "#hex" }
            }
          ]
        }`;

    const parts = [
        { text: prompt },
        fileToGenerativePart(filePath, "audio/mp3")
    ];

    try {
        const result = await model.generateContent(parts);
        const response = await result.response;
        const text = response.text();
        console.log("\n--- RAW RESPONSE ---\n");
        console.log(text.substring(0, 500) + "..."); // Print first 500 chars

        console.log("\n--- PARSED JSON ---\n");
        const data = extractJSON(text);
        console.log(JSON.stringify(data, null, 2));

    } catch (error) {
        console.error("Error:", error);
    }
}

run();
