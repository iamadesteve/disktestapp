import { GoogleGenAI } from "@google/genai";
import { TestResult, DriveHealth } from "../types";

// Helper to format bytes
const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const analyzeDriveResult = async (result: TestResult): Promise<string> => {
  if (!process.env.API_KEY) {
    return "API Key not found. Cannot generate AI analysis.";
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `
      Act as a storage hardware engineer. Analyze the following disk verification report for a non-technical user.
      
      Drive: ${result.driveName}
      Reported Size: ${formatBytes(result.reportedSize)}
      Verified Size: ${formatBytes(result.verifiedSize)}
      Verdict: ${result.verdict}
      Errors: ${result.errorCount}
      Avg Write Speed: ${result.writeSpeedAvg.toFixed(2)} MB/s
      
      Explain what this means. If it's fake, explain how the fake drive works (looping memory). If it's genuine, confirm reliability. Keep it under 3 paragraphs.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text || "Analysis failed.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Failed to connect to AI service for analysis.";
  }
};