const GEMINI_API_KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export interface Panel {
  panel_number: number;
  description: string;
  dialogue: string;
  image_prompt: string;
  image_url?: string;
}

export interface Storyboard {
  story_summary: string;
  panels: Panel[];
}

function getApiKey(): string {
  if (!GEMINI_API_KEY) {
    throw new Error("NEXT_PUBLIC_GEMINI_API_KEY is not set");
  }
  return GEMINI_API_KEY;
}

async function geminiGenerateContent(model: string, body: Record<string, unknown>) {
  const apiKey = getApiKey();
  const response = await fetch(`${GEMINI_API_BASE}/${model}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini request failed (${response.status}): ${errorText}`);
  }

  return response.json();
}

export async function generateStoryboard(storyText: string): Promise<Storyboard> {
  const response = await geminiGenerateContent("gemini-2.5-pro", {
    contents: `You are an expert Manga Storyboard Artist. Transform the following story into a 4-6 panel manga layout.
    
    Story: ${storyText}
    
    Art Style: Modern High-Quality Manga (clean line art, screentones, dynamic ink strokes).
    
    Output strictly in JSON format.`,
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          story_summary: { type: "STRING" },
          panels: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                panel_number: { type: "INTEGER" },
                description: { type: "STRING" },
                dialogue: { type: "STRING" },
                image_prompt: { type: "STRING" },
              },
              required: ["panel_number", "description", "dialogue", "image_prompt"],
            },
          },
        },
        required: ["story_summary", "panels"],
      },
    },
  });

  const text = response?.candidates?.[0]?.content?.parts?.[0]?.text;
  return JSON.parse(text || "{}");
}

export async function generatePanelImage(prompt: string): Promise<string> {
  const response = await geminiGenerateContent("gemini-2.5-flash-image", {
    contents: {
      parts: [
        {
          text: `High-quality modern manga panel, black and white, professional screentones, clean line art, dynamic composition: ${prompt}`,
        },
      ],
    },
    generationConfig: {
      imageConfig: {
        aspectRatio: "1:1",
      },
    },
  });

  for (const part of response?.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("Failed to generate image");
}
