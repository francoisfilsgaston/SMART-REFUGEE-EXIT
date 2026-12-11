import express from "express";
import { createExitRequest } from "../controllers/exitRequestController.js";

const router = express.Router();

//POST: Créer une demande de sortie
router.post("/", createExitRequest);


export default router;