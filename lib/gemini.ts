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

export { generateStoryboard, generatePanelImage } from "./server/gemini-actions";
