import { createTicketService } from "../services/ticketService.js";

// Controller pour créer un billet de sortie
export const createTicket = async (req, res) => {
    try {
        // Récupérer les identifiants
        const { requestId } = req.params;
        const { adminId } = req.body;

        // Appeler le service
        const result = await createTicketService(
            requestId,
            adminId
        );

        // Envoyer la réponse
        res.status(201).json({
            success: true,
            message: "Billet de sortie créé avec succès.",
            data: result.ticket,
            qrToken: result.qrToken
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};