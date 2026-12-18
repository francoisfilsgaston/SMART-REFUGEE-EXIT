import { createTicketService, revokeTicketService, verifyTicketService } from "../services/ticketService.js";

// Controller pour créer et télécharger un billet PDF
export const createTicket = async (req, res) => {
    try {

        const { requestId } = req.params;

        const result = await createTicketService(
            requestId,
            req.user
        );

        // 3. Récupérer le document PDF
        const pdfDocument = result.pdfDocument;

        // 4. Construire le PDF en mémoire
        const chunks = [];

        const pdfBuffer = await new Promise((resolve, reject) => {

            // Recevoir les morceaux du PDF
            pdfDocument.on("data", (chunk) => {
                chunks.push(chunk);
            });

            // Lorsque le PDF est entièrement généré
            pdfDocument.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            // Gérer les erreurs de génération
            pdfDocument.on("error", (error) => {
                reject(error);
            });

            // Finaliser la génération du PDF
            pdfDocument.end();
        });

        // 5. Définir les en-têtes HTTP
        res.setHeader("Content-Type", "application/pdf");

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="billet-${result.ticket.ticketNumber}.pdf"`
        );

        // 6. Envoyer le PDF terminé
        res.status(200).send(pdfBuffer);

    } catch (error) {
        console.error("Erreur lors de la création du billet :", error);

        if (!res.headersSent) {
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
};

// Controller pour vérifier un billet avec son QR code
export const verifyTicket = async (req, res) => {
    try {
        // Récupérer le jeton QR envoyé par le client
        const { qrToken } = req.body;

        // Récupérer automatiquement l'identifiant de l'agent connecté
        const agentId = req.user._id;

        // Appeler le service de vérification
        const result = await verifyTicketService(
            qrToken,
            agentId,
            req.ip
        );

        // Retourner le résultat
        res.status(200).json({
            success: true,
            data: result
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Controller pour révoquer un billet
export const revokeTicket = async (req, res) => {
    try {
        // Récupérer l'identifiant du billet
        const { ticketId } = req.params;

        // Récupérer le motif de révocation
        const { revocationReason } = req.body;

        // Appeler le service avec l'administrateur connecté
        const result = await revokeTicketService(
            ticketId,
            req.user,
            revocationReason,
            req.ip
        );

        res.status(200).json({
            success: true,
            message: "Billet révoqué avec succès.",
            data: result
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};