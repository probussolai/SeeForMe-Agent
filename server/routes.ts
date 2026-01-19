import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import OpenAI from "openai";
import { db } from "./db";
import { conversations, messages } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.post("/api/analyze-image", async (req: Request, res: Response) => {
    try {
      const { image, mode } = req.body;
      
      if (!image) {
        return res.status(400).json({ error: "Image data required" });
      }

      const systemPrompt = mode === "document" 
        ? "You are an OCR assistant. Extract all visible text from images with high accuracy. Format the output naturally as if reading the document aloud."
        : "You are a scene description assistant for visually impaired users. Describe what you see in detail: objects, their positions, colors, and spatial relationships. Be clear and concise.";

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: image },
              },
            ],
          },
        ],
        max_tokens: 500,
      });

      const content = response.choices[0]?.message?.content || "";
      res.json({ content, confidence: 0.95 });
    } catch (error) {
      console.error("Image analysis error:", error);
      res.status(500).json({ error: "Failed to analyze image" });
    }
  });

  app.get("/api/conversations", async (req: Request, res: Response) => {
    try {
      const allConversations = await db
        .select()
        .from(conversations)
        .orderBy(desc(conversations.createdAt));
      res.json(allConversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const [conversation] = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, id));
      
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      
      const conversationMessages = await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, id))
        .orderBy(messages.createdAt);
      
      res.json({ ...conversation, messages: conversationMessages });
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  app.post("/api/conversations", async (req: Request, res: Response) => {
    try {
      const { title } = req.body;
      const [conversation] = await db
        .insert(conversations)
        .values({ title: title || "New Scan" })
        .returning();
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  app.delete("/api/conversations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(messages).where(eq(messages.conversationId, id));
      await db.delete(conversations).where(eq(conversations.id, id));
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ error: "Failed to delete conversation" });
    }
  });

  app.post("/api/text-to-speech", async (req: Request, res: Response) => {
    try {
      const { text, voice = "nova" } = req.body;

      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      const response = await openai.chat.completions.create({
        model: "gpt-audio-mini",
        modalities: ["text", "audio"],
        audio: { voice, format: "mp3" },
        messages: [
          { role: "system", content: "You are a friendly, warm voice assistant. Read the following text in a natural, conversational tone." },
          { role: "user", content: text },
        ],
      });

      const audioData = (response.choices[0]?.message as any)?.audio?.data;
      
      if (!audioData) {
        return res.status(500).json({ error: "No audio generated" });
      }

      const audioBuffer = Buffer.from(audioData, "base64");
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Content-Length", audioBuffer.length);
      res.send(audioBuffer);
    } catch (error) {
      console.error("TTS error:", error);
      res.status(500).json({ error: "Failed to generate speech" });
    }
  });

  app.post("/api/rewrite-text", async (req: Request, res: Response) => {
    try {
      const { text, tone } = req.body;

      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      const toneInstructions: Record<string, string> = {
        professional: "Rewrite this text to sound more professional and formal, suitable for business communication.",
        casual: "Rewrite this text to sound more casual and relaxed, like talking to a friend.",
        simpler: "Rewrite this text using simpler words and shorter sentences, making it easier to understand.",
        formal: "Rewrite this text in a more formal, official style suitable for official documents.",
        shorter: "Rewrite this text to be more concise while keeping the main meaning.",
        friendly: "Rewrite this text to sound warmer and more personal, with a friendly tone.",
      };

      const instruction = toneInstructions[tone] || toneInstructions.simpler;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { 
            role: "system", 
            content: `${instruction} Keep the same meaning but change the tone. Only output the rewritten text, nothing else.`
          },
          { role: "user", content: text },
        ],
        max_tokens: 1000,
      });

      const rewritten = response.choices[0]?.message?.content || text;
      res.json({ rewritten });
    } catch (error) {
      console.error("Rewrite error:", error);
      res.status(500).json({ error: "Failed to rewrite text" });
    }
  });

  app.post("/api/translate", async (req: Request, res: Response) => {
    try {
      const { text, targetLanguage } = req.body;

      if (!text || !targetLanguage) {
        return res.status(400).json({ error: "Text and target language are required" });
      }

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { 
            role: "system", 
            content: `You are a professional translator. Translate the following text to ${targetLanguage}. Only output the translation, nothing else.`
          },
          { role: "user", content: text },
        ],
        max_tokens: 1000,
      });

      const translated = response.choices[0]?.message?.content || text;
      res.json({ translated });
    } catch (error) {
      console.error("Translation error:", error);
      res.status(500).json({ error: "Failed to translate text" });
    }
  });

  app.post("/api/transcribe", async (req: Request, res: Response) => {
    try {
      const { audio } = req.body;

      if (!audio) {
        return res.status(400).json({ error: "Audio data is required" });
      }

      // Extract base64 data and convert to buffer
      const base64Data = audio.split(",")[1] || audio;
      const audioBuffer = Buffer.from(base64Data, "base64");

      // Use OpenAI's toFile helper for Node compatibility
      const audioFile = await openai.toFile(audioBuffer, "audio.webm", { type: "audio/webm" });

      const response = await openai.audio.transcriptions.create({
        model: "gpt-4o-mini-transcribe",
        file: audioFile,
      });

      res.json({ text: response.text });
    } catch (error) {
      console.error("Transcription error:", error);
      res.status(500).json({ error: "Failed to transcribe audio" });
    }
  });

  app.post("/api/conversations/:id/messages", async (req: Request, res: Response) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { content, role = "user" } = req.body;

      await db.insert(messages).values({
        conversationId,
        role,
        content,
      });

      if (role === "user") {
        const conversationMessages = await db
          .select()
          .from(messages)
          .where(eq(messages.conversationId, conversationId))
          .orderBy(messages.createdAt);

        const chatMessages = conversationMessages.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        }));

        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");

        const stream = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: chatMessages,
          stream: true,
          max_tokens: 500,
        });

        let fullResponse = "";

        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content || "";
          if (delta) {
            fullResponse += delta;
            res.write(`data: ${JSON.stringify({ content: delta })}\n\n`);
          }
        }

        await db.insert(messages).values({
          conversationId,
          role: "assistant",
          content: fullResponse,
        });

        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      } else {
        res.status(201).send();
      }
    } catch (error) {
      console.error("Error sending message:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to send message" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to send message" });
      }
    }
  });

  return httpServer;
}
