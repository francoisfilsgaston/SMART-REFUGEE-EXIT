import { createExitRequestService } from "../services/exitRequestService.js";

//Controller pour Créer une demande de sortie
export const createExitRequest = async (req, res) => {
    try {

        // Appeler le Service
        const exitRequest = await createExitRequestService(req.body);

        // Retourner la réponse
        res.status(201).json({
            success: true,
            message: "Demande de sortie créée avec succès.",
            data: exitRequest
        });

    } catch (error) {

        res.status(400).json({
            success: false,
            message: error.message
        });

    }
};