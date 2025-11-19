import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);
const MODEL_NAME = "gemini-2.5-flash"; // Updated to user-requested model

// Helper: Convert File to Base64
export const fileToGenerativePart = async (file, mimeType) => {
    const base64EncodedDataPromise = new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(file);
    });
    console.log("Uploading file with type:", mimeType || file.type);
    return {
        inlineData: { data: await base64EncodedDataPromise, mimeType: mimeType || file.type || 'audio/mp3' },
    };
};

// Robust JSON Extractor
const extractJSON = (text) => {
    try {
        const clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(clean);
    } catch (e) {
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        if (start !== -1 && end !== -1) {
            try {
                return JSON.parse(text.substring(start, end + 1));
            } catch (e2) {
                console.error("JSON Parsing failed on substring:", text.substring(start, end + 1));
                throw e2;
            }
        }
        console.error("JSON Parsing failed. Raw text:", text);
        throw e;
    }
};

export const analyzeAudioNarrative = async (audioFile, fileName) => {
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });

    let promptParts = [
        {
            text: `You are an expert art director and narrative analyst.
        
        Your task:
        1. Analyze the audio (if provided) or title "${fileName}".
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
              "palette": { "sky": "#hex", "ground": "#hex", "sun": "#hex", "hero": "#hex", "accent": "#hex", "mountains": "#hex" },
              "evolution_stage": "GENESIS" | "GROWTH" | "CONFLICT" | "CHAOS" | "RESOLUTION",
              "environment": "VOID" | "ORGANIC" | "DIGITAL_ARCHITECT" | "STORM",
              "chaos_level": 0.0 to 1.0,
              "thought_stream": "A short, poetic phrase representing the AI's internal monologue about this moment."
            }
          ]
        }`
        }
    ];

    if (audioFile) {
        const maxBytes = 19 * 1024 * 1024; // Limit to ~19MB for safety
        const slicedFile = audioFile.slice(0, maxBytes);
        const audioPart = await fileToGenerativePart(slicedFile, audioFile.type);
        promptParts.push(audioPart);
    }

    const result = await model.generateContent(promptParts);
    const response = await result.response;
    const text = response.text();

    return extractJSON(text);
};

export const remixVisuals = async (currentVibe) => {
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });
    const prompt = `
        The current vibe is "${currentVibe}".
        Generate a completely NEW, unique JSON object for a SINGLE "palette" and "aesthetic" to remix the visual experience.
        Choose a different aesthetic from: "cyber_noir", "zen_flow", "retro_grid", "abstract_chaos", "neon_pulse", "ethereal_dream".
        
        Return JSON:
        { 
          "aesthetic": "string",
          "palette": { "sky": "#hex", "ground": "#hex", "sun": "#hex", "hero": "#hex", "accent": "#hex", "mountains": "#hex" } 
        }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    return extractJSON(text);
};

export const chatWithArchive = async (context, userMsg) => {
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });
    const prompt = `
        Context: Users are listening to an audio narrative titled "${context.title}".
        Summary: ${context.summary}.
        Topics: ${context.topics.join(', ')}.
        
        User Question: "${userMsg}"
        
        Answer as a helpful, slightly mysterious "Narrative Engine AI". Keep it brief (under 2 sentences).
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
};
