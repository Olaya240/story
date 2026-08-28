export interface AiPromptRequest {
  action: "policy" | "training" | "career" | "summarize" | "announcement" | "chat";
  prompt: string;
  context?: Record<string, any>;
}

export const generateAiResponse = async (req: AiPromptRequest): Promise<string> => {
  const apiKey = process.env.OPENAI_API_KEY;

  if (apiKey && apiKey !== "mock-key") {
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are Story AI, the executive AI assistant for Story Connect luxury hotel employee experience platform. Provide elegant, helpful, precise, and encouraging advice for hotel managers and staff."
            },
            { role: "user", content: `Action: ${req.action}\nQuery: ${req.prompt}\nContext: ${JSON.stringify(req.context || {})}` }
          ],
          temperature: 0.7
        })
      });

      if (response.ok) {
        const data = (await response.json()) as any;
        return data?.choices?.[0]?.message?.content || "I am glad to assist you with Story Connect.";
      }
    } catch (error) {
      console.error("OpenAI API call failed, falling back to Story AI generator:", error);
    }
  }

  // Intelligent fallback responder for luxury hotel HR & employee experience workflows
  const query = req.prompt.toLowerCase();

  switch (req.action) {
    case "policy":
      if (query.includes("leave") || query.includes("vacation") || query.includes("pto")) {
        return "✨ **Story Hotel Policy - Paid Time Off & Executive Leave**\n\n- All luxury hospitality staff accrue 2.5 days of annual leave per month.\n- High-occupancy blackout periods apply during key holiday galas (Dec 20 - Jan 5).\n- Leave requests must be submitted via the Story Connect portal 14 days in advance and approved by your Department Manager.";
      }
      if (query.includes("dress") || query.includes("uniform") || query.includes("appearance")) {
        return "✨ **Story Hotel Policy - Grooming & Appearance Standards**\n\n- Front-of-house staff must wear tailored hotel attire with gold lapel pins polished daily.\n- Grooming must reflect 5-star luxury standards: neat hair, subtle fragrance, polished footwear.\n- Name badges are worn on the left chest over the heart.";
      }
      return `✨ **Story Hotel Policy Guidance**\n\nRegarding "${req.prompt}": Standard operating procedures mandate strict compliance with guest privacy, luxury etiquette, and safety protocols. Please consult your HR Manager for official handbook documentation.`;

    case "training":
      return `🎓 **Story AI Recommended Learning Path**\n\nBased on current service metrics, we recommend:\n1. **Luxury Service Recovery** (Advanced - 2h 10m)\n2. **Cultural Etiquette & High-Net-Worth Guest Protocol** (Intermediate - 1h 45m)\n3. **Emotional Intelligence & Wellbeing** (Foundation - 1h 15m)\n\nCompleting these will increase your hotel recognition score by +15%.`;

    case "career":
      return `🏆 **Story AI Career Development Pathway**\n\nTo progress to **Guest Experience Supervisor**:\n- **Target Skills**: Escalation Resolution, VIP Butler Service, Multi-Language Greeting.\n- **Recommended Goal**: Achieve 90%+ training completion rate in Rooms & Concierge modules.\n- **Next Milestone**: Request a performance review with your Department Supervisor.`;

    case "summarize":
      return `📝 **Story Executive Summary**\n\n**Key Takeaways from document/announcement:**\n- Elevated standard for guest greeting within 30 seconds of entry.\n- Cross-departmental coordination between Front Desk and Housekeeping to reduce room readiness lag.\n- Mandatory participation in the upcoming Quality Service Refresher week.`;

    case "announcement":
      return `📣 **Draft Announcement: Luxury Standard Enhancement**\n\nDear Story Team,\n\nWe are delighted to introduce our upgraded guest arrival ritual starting next week. This initiative highlights our commitment to 5-star hospitality, warmth, and memorable experiences.\n\nPlease join us for team huddles this Wednesday to review the new standards. Thank you for your unwavering dedication to excellence!\n\nWarm regards,\nExecutive Management`;

    case "chat":
    default:
      return `Hello! I am **Story AI**, your luxury employee experience assistant. I can assist you with hotel policy guidance, training recommendations, career paths, document summaries, or drafting news announcements. How can I help you today?`;
  }
};
