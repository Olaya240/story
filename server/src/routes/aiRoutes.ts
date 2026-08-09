import { Router } from "express";
import { authenticate } from "../middlewares/auth.js";
import { 
  getConversations, 
  createConversation, 
  getConversationById, 
  updateConversation, 
  deleteConversation, 
  addMessage 
} from "../controllers/ai.controller.js";

export const aiRoutes = Router();

aiRoutes.use(authenticate);

aiRoutes.get("/", getConversations);
aiRoutes.post("/", createConversation);
aiRoutes.get("/:id", getConversationById);
aiRoutes.patch("/:id", updateConversation);
aiRoutes.delete("/:id", deleteConversation);
aiRoutes.post("/:id/messages", addMessage);
