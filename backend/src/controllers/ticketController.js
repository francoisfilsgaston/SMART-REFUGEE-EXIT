import { createTicketService } from "../services/ticketService.js";

// Controller pour créer et télécharger un billet PDF
export const createTicket = async (req, res) => {
    try {
        // 1. Récupérer les identifiants
        const { requestId } = req.params;
        const { adminId } = req.body;

        // 2. Appeler le service
        const result = await createTicketService(
            requestId,
            adminId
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