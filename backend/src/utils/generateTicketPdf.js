import PDFDocument from "pdfkit";

// Fonction pour générer le PDF du billet de sortie
export const generateTicketPdf = (ticket, refugee, exitRequest, camp, qrImage) => {

    // Créer un nouveau document PDF
    const doc = new PDFDocument({
        size: "A4",
        margin: 50
    });

    // En-tête du billet
    doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .text("SMART REFUGEE EXIT", {
            align: "center"
        });

    doc
        .moveDown(0.5)
        .fontSize(12)
        .font("Helvetica")
        .text("BILLET DE SORTIE", {
            align: "center"
        });

    doc
        .moveDown(1)
        .fontSize(10)
        .text("Document officiel de déplacement", {
            align: "center"
        });

    doc.moveDown(2);

    // Informations générales du billet
    doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("INFORMATIONS DU BILLET");

    doc.moveDown(0.5);

    doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Numéro du billet : ${ticket.ticketNumber}`)
        .text(`Statut : ${ticket.status}`)
        .text(`Date de délivrance : ${new Date(ticket.issuedAt).toLocaleDateString("fr-FR", {
            timeZone: "Africa/Bujumbura"
        })}`)
        .text(`Date de départ : ${new Date(exitRequest.departureDate).toLocaleDateString("fr-FR", {
            timeZone: "Africa/Bujumbura"
        })}`)
        .text(`Date de retour : ${new Date(exitRequest.returnDate).toLocaleDateString("fr-FR", {
            timeZone: "Africa/Bujumbura"
        })}`);

    doc.moveDown(1.5);

    // Informations du réfugié
    doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("INFORMATIONS DU RÉFUGIÉ");

    doc.moveDown(0.5);

    doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Nom complet : ${refugee.fullName}`)
        .text(`Identifiant officiel : ${refugee.officialId}`)
        .text(`Camp de résidence : ${camp.name}`)
        .text(`Province : ${camp.province}`)
        .text(`Commune : ${camp.commune}`);

    doc.moveDown(1.5);

    // Informations sur le déplacement
    doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("INFORMATIONS DU DÉPLACEMENT");

    doc.moveDown(0.5);

    doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Motif du déplacement : ${exitRequest.reason}`)
        .text(`Destination : ${exitRequest.destination}`);

    doc.moveDown(1.5);

    // Ajouter le QR code au billet
    doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("QR CODE DE VÉRIFICATION");

    doc.moveDown(0.5);

    // Convertir la Data URL Base64 en Buffer
    const qrBuffer = Buffer.from(
        qrImage.split(",")[1],
        "base64"
    );

    // Insérer l'image dans le PDF
    doc.image(qrBuffer, {
        fit: [150, 150],
        align: "center"
    });

    doc.moveDown(1.5);

    // Pied de page du billet
    doc.moveDown(2);

    doc
        .fontSize(9)
        .font("Helvetica")
        .text(
            "Ce billet est personnel et doit être présenté aux agents de contrôle.",
            {
                align: "center"
            }
        );

    doc.moveDown(0.5);

    doc
        .fontSize(8)
        .text(
            "SMART REFUGEE EXIT - Système numérique de gestion des billets de sortie.",
            {
                align: "center"
            }
        );

    // Retourner le document PD
    return doc;
};